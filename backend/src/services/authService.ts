import bcrypt from "bcrypt";
import { staffRepository } from "../repositories/staffRepository";
import { generateAccessToken, generateRefreshToken, verifyRefreshToken } from "../utils/tokens";
import { AppError } from "../utils/AppError";
import { Staff, StaffWithPasswordHash } from "../types/domain";

export interface Session { staff: Staff; accessToken: string; refreshToken: string }

export function publicStaff({ passwordHash: _hash, tokenVersion: _version, ...staff }: StaffWithPasswordHash): Staff {
  return staff;
}

const session = (staff: StaffWithPasswordHash): Session => ({
  staff: publicStaff(staff), accessToken: generateAccessToken(staff), refreshToken: generateRefreshToken(staff)
});

export const authService = {
  async login(email: string, password: string): Promise<Session> {
    const staff = await staffRepository.findByEmail(email);
    if (!staff || !(await bcrypt.compare(password, staff.passwordHash))) {
      throw AppError.unauthorized("Invalid email or password");
    }
    return session(staff);
  },

  async refresh(refreshToken: string): Promise<{ accessToken: string }> {
    let payload: { id: number; v?: number };
    try {
      payload = verifyRefreshToken(refreshToken);
    } catch {
      throw AppError.unauthorized("Invalid or expired refresh token");
    }
    const staff = await staffRepository.findById(payload.id);
    if (!staff) throw AppError.unauthorized("Account no longer exists");
    if ((payload.v ?? 0) !== staff.tokenVersion) throw AppError.unauthorized("Your password was changed. Sign in again.");
    return { accessToken: generateAccessToken(staff) };
  },

  // Signs the account out everywhere else and returns a fresh session.
  async changePassword(id: number, current: string, next: string): Promise<Session> {
    const staff = await staffRepository.findById(id);
    if (!staff) throw AppError.unauthorized("Account no longer exists");
    if (!(await bcrypt.compare(current, staff.passwordHash))) throw AppError.badRequest("Your current password isn’t right.", "currentPassword");
    if (current === next) throw AppError.badRequest("Choose a password you haven’t been using.", "newPassword");
    await staffRepository.setPassword(id, await bcrypt.hash(next, 10), false);
    return session((await staffRepository.findById(id))!);
  }
};
