import { api, unwrap } from "./api";
import { Staff } from "../types/domain";

export interface LoginResult {
  staff: Staff;
  accessToken: string;
  refreshToken: string;
}

export const authService = {
  login: (email: string, password: string) => unwrap<LoginResult>(api.post("/auth/login", { email, password })),
  refresh: (refreshToken: string) => unwrap<{ accessToken: string }>(api.post("/auth/refresh", { refreshToken })),
  me: () => unwrap<Staff>(api.get("/auth/me")),
  changePassword: (currentPassword: string, newPassword: string) => unwrap<LoginResult>(api.post("/auth/change-password", { currentPassword, newPassword }))
};
