import { RowDataPacket } from "mysql2";
import { PoolConnection } from "mysql2/promise";
import { pool } from "../config/db";
import { RefundAmounts, RefundQty, netOfRefunds } from "../utils/refunds";
import { PaymentMethod, Transaction, TransactionLine, TransactionStatus } from "../types/domain";

interface TxRow extends RowDataPacket {
  id: number; receipt_no: string; occurred_date: string; occurred_time: string;
  cashier_id: number | null; cashier_name: string; method: PaymentMethod; status: TransactionStatus;
  subtotal: string; discount: string; tax: string; total: string; paid: string; change_due: string;
  customer_id: number | null; points_earned: number;
  refunded_total: string; refunded_discount: string; refunded_tax: string;
}
interface LineRow extends RowDataPacket {
  id: number; transaction_id: number; product_id: number | null; name: string;
  unit_price: string; qty: number; is_manual: number; refunded_qty: number;
}

const TX_COLUMNS = `id, receipt_no, occurred_date, occurred_time, cashier_id, cashier_name, method, status,
  subtotal, discount, tax, total, paid, change_due, customer_id, points_earned,
  refunded_total, refunded_discount, refunded_tax`;

function toTransaction(r: TxRow, lines: TransactionLine[]): Transaction {
  return {
    id: r.id, receiptNo: r.receipt_no, date: r.occurred_date, time: r.occurred_time,
    cashierId: r.cashier_id, cashierName: r.cashier_name, method: r.method, status: r.status,
    subtotal: Number(r.subtotal), discount: Number(r.discount), tax: Number(r.tax), total: Number(r.total),
    paid: Number(r.paid), changeDue: Number(r.change_due), customerId: r.customer_id,
    pointsEarned: r.points_earned,
    refundedTotal: Number(r.refunded_total), refundedDiscount: Number(r.refunded_discount), refundedTax: Number(r.refunded_tax), lines
  };
}
function toLine(r: LineRow): TransactionLine {
  return { id: r.id, productId: r.product_id, name: r.name, unitPrice: Number(r.unit_price), qty: r.qty, isManual: !!r.is_manual, refundedQty: r.refunded_qty };
}

async function attachLines(rows: TxRow[], db: Pick<PoolConnection, "query"> = pool): Promise<Transaction[]> {
  if (!rows.length) return [];
  const ids = rows.map(r => r.id);
  const [lineRows] = await db.query<LineRow[]>(
    `SELECT id, transaction_id, product_id, name, unit_price, qty, is_manual, refunded_qty FROM transaction_lines WHERE transaction_id IN (${ids.map(() => "?").join(",")})`,
    ids
  );
  const byTx = new Map<number, TransactionLine[]>();
  for (const lr of lineRows) {
    const list = byTx.get(lr.transaction_id) ?? [];
    list.push(toLine(lr));
    byTx.set(lr.transaction_id, list);
  }
  return rows.map(r => toTransaction(r, byTx.get(r.id) ?? []));
}

export const transactionRepository = {
  async findAll(): Promise<Transaction[]> {
    const [rows] = await pool.query<TxRow[]>(`SELECT ${TX_COLUMNS} FROM transactions ORDER BY id DESC`);
    return attachLines(rows);
  },

  async findById(id: number, db: Pick<PoolConnection, "query"> = pool): Promise<Transaction | null> {
    const [rows] = await db.query<TxRow[]>(`SELECT ${TX_COLUMNS} FROM transactions WHERE id = ? LIMIT 1`, [id]);
    if (!rows[0]) return null;
    return (await attachLines(rows, db))[0];
  },

  // Net of any part refunds.
  // Completed rows dated from..to (inclusive) with lines — the shape reportService's ported
  // POS.reports.* functions expect to compute hourly/category/top-seller aggregates.
  async findCompletedWithLines(from: string, to: string): Promise<Transaction[]> {
    const [rows] = await pool.query<TxRow[]>(
      `SELECT ${TX_COLUMNS} FROM transactions WHERE status = 'completed' AND occurred_date BETWEEN ? AND ? ORDER BY id DESC`,
      [from, to]
    );
    return (await attachLines(rows)).map(netOfRefunds);
  },

  // The settings row is held until the sale commits, so two tills charging at
  // the same moment take turns instead of picking the same number.
  async nextReceiptNoTx(conn: PoolConnection): Promise<string> {
    await conn.query("SELECT id FROM settings FOR UPDATE");
    const [rows] = await conn.query<RowDataPacket[]>(
      "SELECT COALESCE(MAX(CAST(SUBSTRING(receipt_no, 3) AS UNSIGNED)), 24806) AS max_num FROM transactions"
    );
    return `R-${Number(rows[0].max_num) + 1}`;
  },

  async createTx(conn: PoolConnection, data: Omit<Transaction, "id" | "lines" | "refundedTotal" | "refundedDiscount" | "refundedTax">, cashSessionId: number | null): Promise<number> {
    const [res]: any = await conn.query(
      `INSERT INTO transactions
        (receipt_no, occurred_date, occurred_time, cashier_id, cashier_name, method, status,
         subtotal, discount, tax, total, paid, change_due, customer_id, points_earned, cash_session_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [data.receiptNo, data.date, data.time, data.cashierId, data.cashierName, data.method, data.status,
        data.subtotal, data.discount, data.tax, data.total, data.paid, data.changeDue, data.customerId, data.pointsEarned, cashSessionId]
    );
    return res.insertId;
  },

  async insertLinesTx(conn: PoolConnection, transactionId: number, lines: Array<Omit<TransactionLine, "refundedQty"> & { unitCost: number | null }>): Promise<void> {
    for (const line of lines) {
      await conn.query(
        "INSERT INTO transaction_lines (transaction_id, product_id, name, unit_price, qty, is_manual, unit_cost) VALUES (?, ?, ?, ?, ?, ?, ?)",
        [transactionId, line.productId, line.name, line.unitPrice, line.qty, line.isManual, line.unitCost]
      );
    }
  },

  // Locked, so two refunds of the same sale can't both count the same item.
  async lockTx(conn: PoolConnection, id: number): Promise<Transaction | null> {
    const [rows] = await conn.query<TxRow[]>(`SELECT ${TX_COLUMNS} FROM transactions WHERE id = ? FOR UPDATE`, [id]);
    return rows[0] ? (await attachLines(rows, conn))[0] : null;
  },

  async refundTx(conn: PoolConnection, id: number, items: RefundQty[], a: RefundAmounts, d: { sessionId: number | null; staffName: string; at: string; restocked: boolean; note: string }): Promise<void> {
    for (const i of items) await conn.query("UPDATE transaction_lines SET refunded_qty = refunded_qty + ? WHERE id = ?", [i.qty, i.lineId]);
    await conn.query(
      `UPDATE transactions SET refunded_total = refunded_total + ?, refunded_discount = refunded_discount + ?, refunded_tax = refunded_tax + ?, status = ? WHERE id = ?`,
      [a.amount, a.discount, a.tax, a.complete ? "refunded" : "completed", id]
    );
    await conn.query(
      "INSERT INTO refunds (transaction_id, cash_session_id, staff_name, refunded_at, amount, restocked, note) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [id, d.sessionId, d.staffName, d.at, a.amount, d.restocked, d.note]
    );
  }
};
