import { RowDataPacket } from "mysql2";
import { PoolConnection } from "mysql2/promise";
import { pool } from "../config/db";
import { Delivery } from "../types/domain";

export interface DeliveryLine { productId: number; productName: string; qty: number; unitCost: number }

export const deliveryRepository = {
  async createTx(conn: PoolConnection, d: Omit<Delivery, "id">, lines: DeliveryLine[]): Promise<number> {
    const [res]: any = await conn.query(
      "INSERT INTO deliveries (received_at, supplier, reference, staff_name, units, total_cost) VALUES (?, ?, ?, ?, ?, ?)",
      [d.receivedAt, d.supplier, d.reference, d.staffName, d.units, d.totalCost]
    );
    await conn.query("INSERT INTO delivery_lines (delivery_id, product_id, product_name, qty, unit_cost) VALUES ?",
      [lines.map(l => [res.insertId, l.productId, l.productName, l.qty, l.unitCost])]);
    return res.insertId;
  },

  async recent(limit: number): Promise<Delivery[]> {
    const [rows] = await pool.query<RowDataPacket[]>(
      "SELECT id, received_at, supplier, reference, staff_name, units, total_cost FROM deliveries ORDER BY id DESC LIMIT ?", [limit]);
    return rows.map(r => ({ id: r.id, receivedAt: r.received_at, supplier: r.supplier, reference: r.reference, staffName: r.staff_name, units: r.units, totalCost: Number(r.total_cost) }));
  }
};
