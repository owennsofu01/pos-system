import { Router } from "express";
import { verifyToken } from "../middleware/verifyToken";
import { requireRole } from "../middleware/requireRole";
import { validateBody } from "../middleware/validate";
import * as cash from "../controllers/cash.controller";

const router = Router();
router.use(verifyToken, requireRole("cashup"));

router.get("/current", cash.current);
router.get("/history", cash.history);
router.post("/open", validateBody(cash.openSchema), cash.open);
router.post("/:id/close", validateBody(cash.closeSchema), cash.close);

export default router;
