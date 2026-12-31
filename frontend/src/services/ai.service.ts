import { api, unwrap } from "./api";
import { RestockItem } from "../types/domain";

export interface AskMessage { role: "user" | "assistant"; content: string }

export const aiService = {
  ask: (question: string, history: AskMessage[]) => unwrap<{ answer: string }>(api.post("/ai/ask", { question, history })),
  reportSummary: (range: "Daily" | "Weekly" | "Monthly") => unwrap<{ summary: string }>(api.post("/ai/report-summary", { range })),
  restock: () => unwrap<RestockItem[]>(api.get("/ai/restock")),
  restockAdvice: () => unwrap<{ advice: string }>(api.post("/ai/restock-advice"))
};
