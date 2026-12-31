import path from "node:path";
import { BACKUP_DIR, BACKUP_NAME, BackupFile, listBackups, writeBackup } from "../db/backup";
import { AppError } from "../utils/AppError";
import { localDate } from "../utils/dates";
import { activityService, Actor } from "./activityService";

let lastError: string | null = null;
let running: Promise<string> | null = null;

function make(reason: "daily" | "manual"): Promise<string> {
  running ??= writeBackup(reason)
    .then(name => { lastError = null; return name; }, err => { lastError = (err as Error).message; throw err; })
    .finally(() => { running = null; });
  return running;
}

async function daily() {
  try {
    const today = localDate(new Date());
    if ((await listBackups()).some(b => b.at.startsWith(today) && b.reason === "daily")) return;
    await make("daily");
  } catch (err) {
    console.error("The daily backup failed:", err);
    // Recorded once a day, not every hour it keeps failing.
    const today = localDate(new Date());
    if (failedOn !== today) {
      failedOn = today;
      await activityService.record(null, "backup", `The daily backup failed: ${(err as Error).message}`).catch(() => {});
    }
  }
}
let failedOn = "";

export const backupService = {
  // Checked at start and then hourly, so a computer that's off overnight still
  // gets its backup when it comes back on.
  startDaily() {
    void daily();
    setInterval(daily, 60 * 60 * 1000).unref();
  },

  async status(): Promise<{ folder: string; lastError: string | null; files: BackupFile[] }> {
    return { folder: BACKUP_DIR, lastError, files: await listBackups() };
  },

  async create(by: Actor): Promise<void> {
    try {
      await make("manual");
    } catch (err) {
      console.error("Backup failed:", err);
      throw new AppError(500, `The backup failed: ${(err as Error).message}`);
    }
    await activityService.record(by, "backup", "Made a backup");
  },

  async fileFor(by: Actor, name: string): Promise<string> {
    if (!BACKUP_NAME.test(name) || !(await listBackups()).some(b => b.name === name)) throw AppError.notFound("That backup no longer exists.");
    await activityService.record(by, "backup", `Downloaded the backup ${name}`);
    return path.join(BACKUP_DIR, name);
  }
};
