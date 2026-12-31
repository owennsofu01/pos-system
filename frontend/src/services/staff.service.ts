import { api, unwrap } from "./api";
import { Role, Staff } from "../types/domain";

export interface NewLogin { staff: Staff; temporaryPassword: string }

export const staffService = {
  list: () => unwrap<Staff[]>(api.get("/staff")),
  create: (data: { name: string; email: string; role: Role }) => unwrap<NewLogin>(api.post("/staff", data)),
  resetPassword: (id: number) => unwrap<NewLogin>(api.post(`/staff/${id}/reset-password`)),
  remove: (id: number) => unwrap<null>(api.delete(`/staff/${id}`))
};
