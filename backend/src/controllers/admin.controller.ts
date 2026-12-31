import { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler";
import { activityService } from "../services/activityService";
import { backupService } from "../services/backupService";
import { ACTIVITY_KINDS, ActivityKind } from "../types/domain";

export const activity = asyncHandler(async (req: Request, res: Response) => {
  const kind = ACTIVITY_KINDS.find(k => k === req.query.kind) as ActivityKind | undefined;
  res.json({ success: true, data: await activityService.list(kind ?? null, Number(req.query.before) || null) });
});

export const backups = asyncHandler(async (_req: Request, res: Response) => {
  res.json({ success: true, data: await backupService.status() });
});

export const createBackup = asyncHandler(async (req: Request, res: Response) => {
  await backupService.create(req.user!);
  res.status(201).json({ success: true, data: await backupService.status() });
});

export const downloadBackup = asyncHandler(async (req: Request, res: Response) => {
  const file = await backupService.fileFor(req.user!, req.params.name);
  await new Promise<void>((resolve, reject) => res.download(file, err => (err ? reject(err) : resolve())));
});
