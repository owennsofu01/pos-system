import { RowDataPacket } from "mysql2";
import { pool } from "../config/db";
import { PaymentMethod } from "../types/domain";

// Totals are added up in the database, so a year of sales stays quick to load.
// Refunded sales are left out throughout, and so is the refunded part of others.
const SALES = "t.status = 'completed' AND t.occurred_date BETWEEN ? AND ?";

export interface DayTotal { date: string; total: number; sales: number; discount: number }
export interface ItemTotal { name: string; category: string; units: number; amount: number; costed: number; cost: number; guessed: boolean }

export const analyticsRepository = {
  async days(from: string, to: string): Promise<DayTotal[]> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT t.occurred_date AS date, SUM(t.total - t.refunded_total) AS total, COUNT(*) AS sales, SUM(t.discount - t.refunded_discount) AS discount
       FROM transactions t WHERE ${SALES} GROUP BY t.occurred_date`, [from, to]);
    return rows.map(r => ({ date: r.date, total: Number(r.total), sales: Number(r.sales), discount: Number(r.discount) }));
  },

  // Uses the cost saved with each sale, or today's for sales made before costs
  // were saved. `costed` is the part of the amount whose cost is known.
  async items(from: string, to: string): Promise<ItemTotal[]> {
    const qty = "(l.qty - l.refunded_qty)", cost = "COALESCE(l.unit_cost, p.cost)";
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT COALESCE(p.name, l.name) AS name, p.category AS category, l.is_manual AS keyed_in, SUM(${qty}) AS units, SUM(${qty} * l.unit_price) AS amount,
              SUM(CASE WHEN ${cost} IS NULL THEN 0 ELSE ${qty} * l.unit_price END) AS costed, SUM(${qty} * COALESCE(${cost}, 0)) AS cost,
              SUM(l.unit_cost IS NULL AND l.is_manual = 0) AS guessed
       FROM transaction_lines l JOIN transactions t ON t.id = l.transaction_id LEFT JOIN products p ON p.id = l.product_id
       WHERE ${SALES} AND l.qty > l.refunded_qty GROUP BY l.product_id, COALESCE(p.name, l.name), p.category, l.is_manual ORDER BY amount DESC`, [from, to]);
    return rows.map(r => ({
      name: r.name, category: r.category ?? (r.keyed_in ? "Keyed in" : "Deleted products"), units: Number(r.units),
      amount: Number(r.amount), costed: Number(r.costed), cost: Number(r.cost), guessed: Number(r.guessed) > 0
    }));
  },

  // Monday is day 0.
  async hours(from: string, to: string): Promise<Array<{ day: number; hour: number; sales: number }>> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT WEEKDAY(t.occurred_date) AS day, CAST(LEFT(t.occurred_time, 2) AS UNSIGNED) AS hour, COUNT(*) AS sales
       FROM transactions t WHERE ${SALES} GROUP BY day, hour`, [from, to]);
    return rows.map(r => ({ day: Number(r.day), hour: Number(r.hour), sales: Number(r.sales) }));
  },

  async methods(from: string, to: string): Promise<Array<{ method: PaymentMethod; amount: number }>> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT t.method AS method, SUM(t.total - t.refunded_total) AS amount FROM transactions t WHERE ${SALES} GROUP BY t.method`, [from, to]);
    return rows.map(r => ({ method: r.method, amount: Number(r.amount) }));
  }
};
