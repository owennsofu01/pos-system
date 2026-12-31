import { RowDataPacket } from "mysql2";
import { PoolConnection } from "mysql2/promise";
import { pool } from "../config/db";
import { CashSession } from "../types/domain";

interface CashRow extends RowDataPacket {
  id: number; staff_id: number; staff_name: string; opened_at: string; opening_cash: string;
  closed_at: string | null; closed_by: string | null; cash_sales: string | null; cash_refunds: string | null;
  counted_cash: string | null; note: string;
}

const COLUMNS = "id, staff_id, staff_name, opened_at, opening_cash, closed_at, closed_by, cash_sales, cash_refunds, counted_cash, note";
const money = (v: string | null) => (v === null ? null : Number(v));

const toSession = (r: CashRow): CashSession => ({
  id: r.id, staffId: r.staff_id, staffName: r.staff_name, openedAt: r.opened_at, openingCash: Number(r.opening_cash),
  closedAt: r.closed_at, closedBy: r.closed_by, cashSales: money(r.cash_sales), cashRefunds: money(r.cash_refunds),
  countedCash: money(r.counted_cash), note: r.note
});

export const cashRepository = {
  async findOpen(staffId: number): Promise<CashSession | null> {
    const [rows] = await pool.query<CashRow[]>(`SELECT ${COLUMNS} FROM cash_sessions WHERE open_staff_id = ?`, [staffId]);
    return rows[0] ? toSession(rows[0]) : null;
  },

  // Every lock on an open till goes through here: taking them in one order is
  // what keeps sales and closing from deadlocking. It also means a sale can't
  // slip in while its till is being closed.
  async lockOpenIdTx(conn: PoolConnection, staffId: number): Promise<number | null> {
    const [rows] = await conn.query<CashRow[]>("SELECT id FROM cash_sessions WHERE open_staff_id = ? FOR UPDATE", [staffId]);
    return rows[0]?.id ?? null;
  },

  async findById(id: number, db: Pick<PoolConnection, "query"> = pool): Promise<CashSession | null> {
    const [rows] = await db.query<CashRow[]>(`SELECT ${COLUMNS} FROM cash_sessions WHERE id = ?`, [id]);
    return rows[0] ? toSession(rows[0]) : null;
  },

  async open(staffId: number, staffName: string, openingCash: number, at: string): Promise<void> {
    await pool.query(
      "INSERT INTO cash_sessions (staff_id, open_staff_id, staff_name, opened_at, opening_cash) VALUES (?, ?, ?, ?, ?)",
      [staffId, staffId, staffName, at, openingCash]
    );
  },

  // Cash in counts sales refunded later too: the money did arrive. The refund
  // is then taken off whichever till paid it out.
  async totalsTx(conn: PoolConnection, id: number): Promise<{ sales: number; refunds: number }> {
    const [rows] = await conn.query<RowDataPacket[]>(
      `SELECT (SELECT COALESCE(SUM(total), 0) FROM transactions WHERE method = 'cash' AND cash_session_id = ?) AS sales,
              (SELECT COALESCE(SUM(r.amount), 0) FROM refunds r JOIN transactions t ON t.id = r.transaction_id WHERE t.method = 'cash' AND r.cash_session_id = ?) AS refunds`,
      [id, id]
    );
    return { sales: Number(rows[0].sales), refunds: Number(rows[0].refunds) };
  },

  async closeTx(conn: PoolConnection, id: number, d: { at: string; by: string; sales: number; refunds: number; counted: number; note: string }): Promise<void> {
    await conn.query(
      `UPDATE cash_sessions SET open_staff_id = NULL, closed_at = ?, closed_by = ?, cash_sales = ?, cash_refunds = ?, counted_cash = ?, note = ? WHERE id = ?`,
      [d.at, d.by, d.sales, d.refunds, d.counted, d.note, id]
    );
  },

  async recent(staffId: number | null): Promise<CashSession[]> {
    const [rows] = await pool.query<CashRow[]>(
      `SELECT ${COLUMNS} FROM cash_sessions ${staffId === null ? "" : "WHERE staff_id = ?"} ORDER BY closed_at IS NULL DESC, id DESC LIMIT 60`,
      staffId === null ? [] : [staffId]
    );
    return rows.map(toSession);
  }
};
