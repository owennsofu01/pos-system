import { FormEvent, useEffect, useRef, useState } from "react";
import { aiService, AskMessage } from "../services/ai.service";
import { useAskStore } from "../store/askStore";
import { useAuthStore } from "../store/authStore";
import { errorText } from "../utils/errorText";
import { Input } from "../components/ui/Input";
import { Button } from "../components/ui/Button";
import { Page } from "../components/ui/Page";
import { Panel } from "../components/ui/Panel";
import { cn } from "../utils/cn";

const EXAMPLES = ["What should I reorder?", "What sold best this month?", "How does this week compare with last week?", "Which products aren’t selling?"];

export function AskPage() {
  const messages = useAskStore(s => s.messages);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => { scroller.current?.scrollTo({ top: scroller.current.scrollHeight }); }, [messages.length, busy, error]);

  async function ask(question: string) {
    const text = question.trim();
    if (!text || busy) return;
    const asker = useAuthStore.getState().staff?.id;
    const add = (m: AskMessage) => useAskStore.setState(s => ({ messages: [...s.messages, m] }));
    const history = messages.slice(-6);
    add({ role: "user", content: text });
    setDraft("");
    setError("");
    setBusy(true);
    try {
      const { answer } = await aiService.ask(text, history);
      if (useAuthStore.getState().staff?.id === asker) add({ role: "assistant", content: answer });
    } catch (err) {
      // Put the question back so it can be sent again.
      useAskStore.setState(s => ({ messages: s.messages.slice(0, -1) }));
      setDraft(text);
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Page title="Ask AI" actions={messages.length > 0 && <Button disabled={busy} onClick={() => { useAskStore.setState({ messages: [] }); setError(""); }}>Start over</Button>}>
      <Panel className="flex flex-col h-[calc(100dvh-10rem)] lg:h-[calc(100dvh-7.5rem)] min-h-[360px] overflow-hidden">
        <div ref={scroller} aria-live="polite" className="flex-1 min-h-0 overflow-y-auto p-4 md:p-5 flex flex-col gap-3">
          {messages.length === 0 && (
            <div className="max-w-md">
              <p className="text-muted mb-3">Answers come from your recorded sales and stock. Try one of these, or type your own question.</p>
              <div className="flex flex-col items-start gap-2">
                {EXAMPLES.map(q => <Button key={q} className="text-left" onClick={() => ask(q)}>{q}</Button>)}
              </div>
            </div>
          )}
          {messages.map((m, i) => (
            <p key={i} className={cn("max-w-[90%] md:max-w-[70ch] px-3.5 py-2 rounded-lg whitespace-pre-line break-words", m.role === "user" ? "self-end bg-accent text-white" : "self-start bg-bg")}>{m.content}</p>
          ))}
          {busy && <p className="self-start px-3.5 py-2 rounded-lg bg-bg text-muted animate-pulse">Checking your figures…</p>}
          {error && <p role="alert" className="px-3.5 py-2 rounded-lg text-sm bg-danger-100 text-danger">{error}</p>}
        </div>
        <div className="flex-none p-3 border-t border-divider">
          <form onSubmit={(e: FormEvent) => { e.preventDefault(); void ask(draft); }} className="flex gap-2">
            <Input aria-label="Your question" placeholder="Ask about sales or stock" maxLength={500} value={draft} onChange={e => setDraft(e.target.value)} />
            <Button type="submit" variant="primary" loading={busy} disabled={!draft.trim()}>Ask</Button>
          </form>
          <p className="mt-2 text-[13px] text-muted">AI can make mistakes. Your question and shop figures go to Groq, so leave out customer details.</p>
        </div>
      </Panel>
    </Page>
  );
}
