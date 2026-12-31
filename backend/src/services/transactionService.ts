import { activityService, Actor } from "./activityService";
import { RefundQty, refundAmounts } from "../utils/refunds";
import { localDate, localDateTime } from "../utils/dates";
import { pool } from "../config/db";
import { transactionRepository } from "../repositories/transactionRepository";
import { cashRepository } from "../repositories/cashRepository";
import { productRepository } from "../repositories/productRepository";
import { customerRepository } from "../repositories/customerRepository";
import { inventoryRepository } from "../repositories/inventoryRepository";
import { settingsRepository } from "../repositories/settingsRepository";
import { AppError } from "../utils/AppError";
import { computeTotals } from "../utils/pricing";
import { round2 } from "../utils/money";
import { PaymentMethod, Transaction, TransactionLine } from "../types/domain";

export interface CheckoutLineInput {
  productId: number | null;
  name?: string;
  unitPrice?: number;
  qty: number;
}

export interface CheckoutInput {
  lines: CheckoutLineInput[];
  discountInput: string;
  method: PaymentMethod;
  tendered?: number;
  customerId: number | null;
  cashierId: number;
  cashierName: string;
}

export const transactionService = {
  list: (): Promise<Transaction[]> => transactionRepository.findAll(),
  get: (id: number): Promise<Transaction | null> => transactionRepository.findById(id),

  async checkout(input: CheckoutInput): Promise<Transaction> {
    if (!input.lines.length) throw AppError.badRequest("Cart is empty.");

    // Resolve each line against the current catalog so price/name/stock are
    // authoritative from the server, not whatever the client cached.
    const resolvedLines: Array<TransactionLine & { unitCost: number | null }> = [];
    for (const line of input.lines) {
      if (line.productId) {
        const product = await productRepository.findById(line.productId);
        if (!product) throw AppError.badRequest(`Product ${line.productId} no longer exists.`);
        if (product.qty < line.qty) throw AppError.conflict(`Only ${product.qty} of "${product.name}" left in stock.`);
        resolvedLines.push({ productId: product.id, name: product.name, unitPrice: product.price, qty: line.qty, isManual: false, refundedQty: 0, unitCost: product.cost });
      } else {
        if (!line.name || !(Number(line.unitPrice) > 0)) throw AppError.badRequest("Manual lines need a description and a price.");
        resolvedLines.push({ productId: null, name: line.name, unitPrice: round2(line.unitPrice!), qty: line.qty, isManual: true, refundedQty: 0, unitCost: null });
      }
    }

    const settings = await settingsRepository.get();
    const totals = computeTotals(resolvedLines.map(l => ({ unitPrice: l.unitPrice, qty: l.qty })), input.discountInput, settings.taxRate);
    const paid = input.method === "cash" ? round2(Number(input.tendered) || 0) : totals.total;
    if (paid + 0.001 < totals.total) throw AppError.badRequest("Payment is short of the total.");

    const pointsEarned = input.customerId ? Math.floor(totals.total * (Number(settings.pointsPerUnit) || 0)) : 0;
    const money = await activityService.money();
    const now = new Date();
    const date = localDate(now);
    const time = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;

    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      const cashSessionId = await cashRepository.lockOpenIdTx(conn, input.cashierId);
      const receiptNo = await transactionRepository.nextReceiptNoTx(conn);
      // Everywhere, the customer is locked first, then products in id order, and
      // only then are rows that refer to them added. Otherwise two sales could
      // each hold what the other needs.
      if (input.customerId) {
        await customerRepository.creditLoyaltyTx(conn, input.customerId, pointsEarned, totals.total);
      }
      for (const line of byProduct(resolvedLines)) {
        if (!line.productId) continue;
        await productRepository.adjustQtyTx(conn, line.productId, -line.qty);
      }
      const txId = await transactionRepository.createTx(conn, {
        receiptNo, date, time, cashierId: input.cashierId, cashierName: input.cashierName,
        method: input.method, status: "completed",
        subtotal: totals.subtotal, discount: totals.discount, tax: totals.tax, total: totals.total,
        paid, changeDue: round2(paid - totals.total), customerId: input.customerId, pointsEarned
      }, cashSessionId);
      await transactionRepository.insertLinesTx(conn, txId, resolvedLines);

      await inventoryRepository.logManyForLinesTx(conn, resolvedLines, "sale", receiptNo, -1);

      if (totals.discount > 0) {
        const percent = Math.round((totals.discount / totals.subtotal) * 1000) / 10;
        await activityService.record({ id: input.cashierId, name: input.cashierName }, "discount", `Gave ${percent}% off (${money(totals.discount)}) on ${receiptNo}`, conn);
      }

      await conn.commit();
      // On this connection: asking the pool for another while holding one can
      // leave every request waiting on the rest.
      return (await transactionRepository.findById(txId, conn))!;
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  },

  // Without `items`, everything not yet refunded goes back.
  async refund(id: number, by: Actor, input: { items?: RefundQty[]; restock: boolean; note: string }): Promise<Transaction> {
    const money = await activityService.money();
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      const sessionId = await cashRepository.lockOpenIdTx(conn, by.id);
      const tx = await transactionRepository.lockTx(conn, id);
      if (!tx) throw AppError.notFound("Transaction not found.");
      if (tx.status === "refunded") throw AppError.badRequest("Transaction is already refunded.");

      const items = input.items ?? tx.lines.map(l => ({ lineId: l.id!, qty: l.qty - l.refundedQty })).filter(i => i.qty > 0);
      if (new Set(items.map(i => i.lineId)).size !== items.length) throw AppError.badRequest("Each item can only be listed once.");
      const returned = items.map(i => {
        const line = tx.lines.find(l => l.id === i.lineId);
        if (!line) throw AppError.badRequest("That item isn’t on this sale.");
        const left = line.qty - line.refundedQty;
        if (i.qty > left) throw AppError.conflict(left ? `Only ${left} of ${line.name} left to refund.` : `${line.name} is already refunded.`);
        return { ...line, qty: i.qty };
      });

      const amounts = refundAmounts(tx, items);
      await transactionRepository.refundTx(conn, id, items, amounts, { sessionId, staffName: by.name, at: localDateTime(new Date()), restocked: input.restock, note: input.note });
      if (tx.customerId) await customerRepository.takeBackLoyaltyTx(conn, tx.customerId, amounts.points, amounts.amount, amounts.complete);
      if (input.restock) {
        for (const line of byProduct(returned)) if (line.productId) await productRepository.adjustQtyTx(conn, line.productId, line.qty);
        await inventoryRepository.logManyForLinesTx(conn, returned, "purchase_return", tx.receiptNo, 1);
      }

      const what = returned.map(l => `${l.qty} × ${l.name}`).join(", ");
      const extras = `${input.restock ? "" : " Not put back in stock."}${input.note ? ` Note: ${input.note}` : ""}`;
      await activityService.record(by, "refund", `Refunded ${money(amounts.amount)} on ${tx.receiptNo}: ${what.length > 250 ? `${what.slice(0, 250)}…` : what}.${extras}`, conn);
      await conn.commit();
      return (await transactionRepository.findById(id, conn))!;
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  }
};

const byProduct = <T extends { productId: number | null }>(lines: T[]): T[] => [...lines].sort((a, b) => (a.productId ?? 0) - (b.productId ?? 0));
