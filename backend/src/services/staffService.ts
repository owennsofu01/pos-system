import bcrypt from "bcrypt";
import { staffRepository } from "../repositories/staffRepository";
import { publicStaff } from "./authService";
import { activityService } from "./activityService";
import { AppError } from "../utils/AppError";
import { AuthPayload } from "../middleware/verifyToken";
import { temporaryPassword } from "../utils/passwords";
import { Role } from "../types/roles";
import { Staff } from "../types/domain";

// The temporary password is shown once, to whoever created it, and never stored.
export interface NewLogin { staff: Staff; temporaryPassword: string }

export const staffService = {
  list: (): Promise<Staff[]> => staffRepository.findAll(),

  async create(by: AuthPayload, name: string, email: string, role: Role): Promise<NewLogin> {
    if (role === "admin" && by.role !== "admin") throw AppError.forbidden("Only an admin can add another admin.");
    const existing = await staffRepository.findByEmail(email);
    if (existing) throw AppError.conflict("A staff account with that email already exists.");
    const password = temporaryPassword();
    const passwordHash = await bcrypt.hash(password, 10);
    const staff = await staffRepository.create(name, email, passwordHash, role);
    await activityService.record(by, "staff", `Added ${name} as ${role}`);
    return { staff, temporaryPassword: password };
  },

  async resetPassword(by: AuthPayload, id: number): Promise<NewLogin> {
    const staff = await staffRepository.findById(id);
    if (!staff) throw AppError.notFound("That account no longer exists.");
    if (id === by.id) throw AppError.badRequest("Use Change password for your own account.");
    // Otherwise a manager could take over an admin account.
    if (staff.role === "admin" && by.role !== "admin") throw AppError.forbidden("Only an admin can reset an admin’s password.");
    const password = temporaryPassword();
    await staffRepository.setPassword(id, await bcrypt.hash(password, 10), true);
    await activityService.record(by, "staff", `Reset ${staff.name}’s password`);
    return { staff: publicStaff(staff), temporaryPassword: password };
  },

  // Nobody can remove themselves, so there's always an admin left.
  async remove(by: AuthPayload, id: number): Promise<void> {
    const staff = await staffRepository.findById(id);
    if (!staff) return;
    if (id === by.id) throw AppError.badRequest("You can’t remove your own account.");
    if (staff.role === "admin" && by.role !== "admin") throw AppError.forbidden("Only an admin can remove an admin.");
    await staffRepository.remove(id);
    await activityService.record(by, "staff", `Removed ${staff.name} (${staff.role})`);
  }
};
