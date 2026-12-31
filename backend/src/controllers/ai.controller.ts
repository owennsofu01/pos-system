import { Request, Response } from "express";
import { z } from "zod";
import { asyncHandler } from "../utils/asyncHandler";
import { aiService } from "../services/aiService";

export const askSchema = z.object({
  question: z.string().trim().min(1, "Type a question first.").max(500, "Keep the question under 500 characters."),
  history: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(2000) })).max(6).default([])
});
export const summarySchema = z.object({ range: z.enum(["Daily", "Weekly", "Monthly"]) });

export const ask = asyncHandler(async (req: Request, res: Response) => {
  const { question, history } = req.body as z.infer<typeof askSchema>;
  res.json({ success: true, data: await aiService.ask(question, history) });
});

export const reportSummary = asyncHandler(async (req: Request, res: Response) => {
  res.json({ success: true, data: await aiService.reportSummary((req.body as z.infer<typeof summarySchema>).range) });
});

export const restock = asyncHandler(async (_req: Request, res: Response) => {
  res.json({ success: true, data: await aiService.restock() });
});

export const restockAdvice = asyncHandler(async (_req: Request, res: Response) => {
  res.json({ success: true, data: await aiService.restockAdvice() });
});
