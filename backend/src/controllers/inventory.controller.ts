import { Request, Response } from "express";
import { z } from "zod";
import { asyncHandler } from "../utils/asyncHandler";
import { inventoryService } from "../services/inventoryService";

export const adjustSchema = z.object({
  delta: z.number().int().refine(n => n !== 0, "Delta must not be zero")
});

export const deliverySchema = z.object({
  supplier: z.string().trim().max(160).default(""),
  reference: z.string().trim().max(80).default(""),
  items: z.array(z.object({
    productId: z.number().int().positive(),
    qty: z.number().int().positive("Enter how many arrived.").max(1_000_000),
    unitCost: z.number().min(0, "Costs can’t be negative.").max(9_999_999)
  })).min(1, "Add at least one product.").max(300)
});

export const receive = asyncHandler(async (req: Request, res: Response) => {
  res.status(201).json({ success: true, data: await inventoryService.receive(req.user!, req.body as z.infer<typeof deliverySchema>) });
});

export const deliveries = asyncHandler(async (_req: Request, res: Response) => {
  res.json({ success: true, data: await inventoryService.deliveries() });
});

export const rows = asyncHandler(async (_req: Request, res: Response) => {
  res.json({ success: true, data: await inventoryService.rows() });
});

export const log = asyncHandler(async (_req: Request, res: Response) => {
  res.json({ success: true, data: await inventoryService.log(20) });
});

export const adjust = asyncHandler(async (req: Request, res: Response) => {
  const { delta } = req.body as z.infer<typeof adjustSchema>;
  await inventoryService.adjust(req.user!, Number(req.params.id), delta);
  res.json({ success: true, data: null });
});
