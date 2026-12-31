import axios from "axios";
import { api, unwrap } from "./api";
import { ActivityEntry, ActivityKind, BackupStatus } from "../types/domain";

export const adminService = {
  activity: (kind: ActivityKind | "all", before?: number) =>
    unwrap<ActivityEntry[]>(api.get("/admin/activity", { params: { kind: kind === "all" ? undefined : kind, before } })),
  backups: () => unwrap<BackupStatus>(api.get("/admin/backups")),
  createBackup: () => unwrap<BackupStatus>(api.post("/admin/backups")),

  async downloadBackup(name: string): Promise<void> {
    const { data } = await api.get<Blob>(`/admin/backups/${name}`, { responseType: "blob" }).catch(err => {
      throw new Error(axios.isAxiosError(err) && err.response?.status === 404 ? "That backup no longer exists." : "The download failed. Try again.");
    });
    const url = URL.createObjectURL(data);
    const link = Object.assign(document.createElement("a"), { href: url, download: name });
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  }
};
