import { Router } from "express";
import { verifyToken } from "../middleware/verifyToken";
import { requireRole } from "../middleware/requireRole";
import * as admin from "../controllers/admin.controller";

// Admins only: the record of what everyone did, and copies of all the data.
const router = Router();
router.use(verifyToken, requireRole("activity"));

router.get("/activity", admin.activity);
router.get("/backups", admin.backups);
router.post("/backups", admin.createBackup);
router.get("/backups/:name", admin.downloadBackup);

export default router;
