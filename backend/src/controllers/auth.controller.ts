import { Request, Response } from "express";
import { z } from "zod";
import { asyncHandler } from "../utils/asyncHandler";
import { authService, publicStaff } from "../services/authService";
import { staffRepository } from "../repositories/staffRepository";
import { AppError } from "../utils/AppError";

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1)
});

export const refreshSchema = z.object({
  refreshToken: z.string().min(1)
});

const newPassword = z.string().min(8, "Use at least 8 characters.").max(72, "Use 72 characters or fewer.");
export const changePasswordSchema = z.object({ currentPassword: z.string().min(1, "Enter your current password."), newPassword });

export const login = asyncHandler(async (req: Request, res: Response) => {
  const { email, password } = req.body as z.infer<typeof loginSchema>;
  const result = await authService.login(email, password);
  res.json({ success: true, data: result });
});

export const refresh = asyncHandler(async (req: Request, res: Response) => {
  const { refreshToken } = req.body as z.infer<typeof refreshSchema>;
  const result = await authService.refresh(refreshToken);
  res.json({ success: true, data: result });
});

export const changePassword = asyncHandler(async (req: Request, res: Response) => {
  const { currentPassword, newPassword } = req.body as z.infer<typeof changePasswordSchema>;
  res.json({ success: true, data: await authService.changePassword(req.user!.id, currentPassword, newPassword) });
});

export const me = asyncHandler(async (req: Request, res: Response) => {
  const staff = await staffRepository.findById(req.user!.id);
  if (!staff) throw AppError.unauthorized("Account no longer exists");
  res.json({ success: true, data: publicStaff(staff) });
});
