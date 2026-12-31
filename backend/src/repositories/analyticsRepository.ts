import { RowDataPacket } from "mysql2";
import { pool } from "../config/db";
import { PaymentMethod } from "../types/domain";

// Totals are added up in the database, so a year of sales stays quick to load.
// Refunded sales are left out throughout.
const SALES = "t.status = 'completed' AND t.occurred_date BETWEEN ? AND ?";

export interface DayTotal { date: string; total: number; sales: number; discount: number }
export interface ItemTotal { productId: number | null; name: string; category: string | null; units: number; amount: number; cost: number }

export const analyticsRepository = {
  async days(from: string, to: string): Promise<DayTotal[]> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT t.occurred_date AS date, SUM(t.total) AS total, COUNT(*) AS sales, SUM(t.discount) AS discount
       FROM transactions t WHERE ${SALES} GROUP BY t.occurred_date`, [from, to]);
    return rows.map(r => ({ date: r.date, total: Number(r.total), sales: Number(r.sales), discount: Number(r.discount) }));
  },

  // Costs are today's: the cost at the time of sale isn't recorded.
  async items(from: string, to: string): Promise<ItemTotal[]> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT l.product_id AS productId, COALESCE(p.name, l.name) AS name, p.category AS category,
              SUM(l.qty) AS units, SUM(l.qty * l.unit_price) AS amount, SUM(l.qty * COALESCE(p.cost, 0)) AS cost
       FROM transaction_lines l JOIN transactions t ON t.id = l.transaction_id LEFT JOIN products p ON p.id = l.product_id
       WHERE ${SALES} GROUP BY l.product_id, COALESCE(p.name, l.name), p.category ORDER BY amount DESC`, [from, to]);
    return rows.map(r => ({ productId: r.productId, name: r.name, category: r.category, units: Number(r.units), amount: Number(r.amount), cost: Number(r.cost) }));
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
      `SELECT t.method AS method, SUM(t.total) AS amount FROM transactions t WHERE ${SALES} GROUP BY t.method`, [from, to]);
    return rows.map(r => ({ method: r.method, amount: Number(r.amount) }));
  }
};
