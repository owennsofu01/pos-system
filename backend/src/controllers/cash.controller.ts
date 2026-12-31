import { Request, Response } from "express";
import { z } from "zod";
import { asyncHandler } from "../utils/asyncHandler";
import { cashService } from "../services/cashService";

const amount = z.number().min(0, "The amount can’t be negative.").max(9_999_999, "That amount is too large.");
export const openSchema = z.object({ openingCash: amount });
export const closeSchema = z.object({ countedCash: amount, note: z.string().trim().max(300, "Keep the note under 300 characters.").default("") });

export const current = asyncHandler(async (req: Request, res: Response) => {
  res.json({ success: true, data: await cashService.current(req.user!) });
});

export const history = asyncHandler(async (req: Request, res: Response) => {
  res.json({ success: true, data: await cashService.history(req.user!) });
});

export const open = asyncHandler(async (req: Request, res: Response) => {
  res.status(201).json({ success: true, data: await cashService.open(req.user!, (req.body as z.infer<typeof openSchema>).openingCash) });
});

export const close = asyncHandler(async (req: Request, res: Response) => {
  const { countedCash, note } = req.body as z.infer<typeof closeSchema>;
  res.json({ success: true, data: await cashService.close(req.user!, Number(req.params.id), countedCash, note) });
});
