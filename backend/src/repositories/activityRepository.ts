import { RowDataPacket } from "mysql2";
import { PoolConnection } from "mysql2/promise";
import { pool } from "../config/db";
import { ActivityEntry, ActivityKind } from "../types/domain";

export const activityRepository = {
  async add(entry: Omit<ActivityEntry, "id">, conn?: PoolConnection): Promise<void> {
    await (conn ?? pool).query(
      "INSERT INTO activity_log (occurred_at, staff_id, staff_name, kind, summary) VALUES (?, ?, ?, ?, ?)",
      [entry.at, entry.staffId, entry.staffName, entry.kind, entry.summary.slice(0, 500)]
    );
  },

  // Newest first; `before` is the last id already shown.
  async list(kind: ActivityKind | null, before: number | null, limit: number): Promise<ActivityEntry[]> {
    const where = [kind && "kind = ?", before && "id < ?"].filter(Boolean).join(" AND ");
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT id, occurred_at, staff_id, staff_name, kind, summary FROM activity_log ${where ? `WHERE ${where}` : ""} ORDER BY id DESC LIMIT ?`,
      [...(kind ? [kind] : []), ...(before ? [before] : []), limit]
    );
    return rows.map(r => ({ id: r.id, at: r.occurred_at, staffId: r.staff_id, staffName: r.staff_name, kind: r.kind, summary: r.summary }));
  }
};
