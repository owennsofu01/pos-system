import { PoolConnection } from "mysql2/promise";
import { activityRepository } from "../repositories/activityRepository";
import { settingsRepository } from "../repositories/settingsRepository";
import { ActivityEntry, ActivityKind, CURRENCIES } from "../types/domain";
import { localDateTime } from "../utils/dates";

export interface Actor { id: number; name: string }

export const activityService = {
  // Pass the transaction's connection where there is one, so the change and
  // its record are saved together or not at all.
  record: (by: Actor | null, kind: ActivityKind, summary: string, conn?: PoolConnection): Promise<void> =>
    activityRepository.add({ at: localDateTime(new Date()), staffId: by?.id ?? null, staffName: by?.name ?? "System", kind, summary }, conn),

  list: (kind: ActivityKind | null, before: number | null): Promise<ActivityEntry[]> => activityRepository.list(kind, before, 50),

  // Money written the way the shop writes it.
  async money(): Promise<(n: number) => string> {
    const { currency } = await settingsRepository.get();
    const c = CURRENCIES.find(x => x.code === currency);
    const digits = currency === "JPY" ? 0 : 2;
    return n => `${c?.symbol ?? currency}${c?.space ? " " : ""}${n.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: Math.max(digits, n % 0.01 > 0.00001 && n < 1 ? 4 : digits) })}`;
  }
};
