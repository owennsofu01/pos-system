import { env } from "../config/env";
import { AppError } from "../utils/AppError";

export interface AiMessage { role: "system" | "user" | "assistant"; content: string }

const URL = "https://api.groq.com/openai/v1/chat/completions";

export async function askGroq(messages: AiMessage[]): Promise<string> {
  if (!env.groq.apiKey) throw new AppError(503, "AI isn’t set up. Add GROQ_API_KEY to backend/.env and restart.");

  let res: Response;
  try {
    res = await fetch(URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${env.groq.apiKey}` },
      body: JSON.stringify({ model: env.groq.model, messages, temperature: 0.2, max_completion_tokens: 1500, reasoning_effort: "low", include_reasoning: false }),
      signal: AbortSignal.timeout(30_000)
    });
  } catch {
    throw new AppError(503, "The AI service didn’t answer. Check the internet connection and try again.");
  }

  if (!res.ok) {
    console.error(`Groq ${res.status}:`, (await res.text().catch(() => "")).slice(0, 300));
    if (res.status === 429) throw new AppError(503, "The AI service is busy or its usage limit is reached. Try again in a minute.");
    if (res.status === 401) throw new AppError(503, "The AI service rejected the key. Check GROQ_API_KEY in backend/.env.");
    throw new AppError(503, "The AI service couldn’t answer that. Try again.");
  }

  const body = (await res.json().catch(() => null)) as { choices?: Array<{ message?: { content?: string } }> } | null;
  // Shown as plain text, so drop any Markdown marks that slip through.
  const text = body?.choices?.[0]?.message?.content?.replace(/\*\*|__|^#+\s*/gm, "").replace(/\u2011/g, "-").replace(/[\u00a0\u202f]/g, " ").replace(/ (?=%)/g, "").trim();
  if (!text) throw new AppError(503, "The AI service sent an empty answer. Try again.");
  return text;
}
