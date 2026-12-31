import { Router } from "express";
import rateLimit from "express-rate-limit";
import { verifyToken } from "../middleware/verifyToken";
import { requireRole } from "../middleware/requireRole";
import { validateBody } from "../middleware/validate";
import * as ai from "../controllers/ai.controller";

const router = Router();
router.use(verifyToken);

// Every call here is billed to the shop's Groq account.
const aiLimiter = rateLimit({
  windowMs: 5 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false,
  message: { success: false, message: "That’s a lot of AI requests. Wait a few minutes, then try again." }
});

router.post("/ask", requireRole("assistant"), aiLimiter, validateBody(ai.askSchema), ai.ask);
router.post("/report-summary", requireRole("reports"), aiLimiter, validateBody(ai.summarySchema), ai.reportSummary);
router.get("/restock", requireRole("inventory"), ai.restock); // arithmetic only, no AI call
router.post("/restock-advice", requireRole("inventory"), aiLimiter, ai.restockAdvice);

export default router;
