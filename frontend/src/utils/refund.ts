import { Transaction } from "../types/domain";

const round2 = (n: number) => Math.round(n * 100) / 100;
export const refundable = (l: Transaction["lines"][number]) => l.qty - l.refundedQty;

// What the server will give back for these quantities. Mirrors
// backend/src/utils/refunds.ts, which has the final say.
export function refundAmount(tx: Transaction, qty: Record<number, number>): number {
  const returned = (l: Transaction["lines"][number]) => l.refundedQty + (qty[l.id!] ?? 0);
  if (tx.lines.every(l => returned(l) === l.qty)) return round2(tx.total - tx.refundedTotal);
  const value = (of: (l: Transaction["lines"][number]) => number) => tx.lines.reduce((a, l) => a + l.unitPrice * of(l), 0);
  const whole = value(l => l.qty);
  return whole > 0 ? round2(round2((tx.total * value(returned)) / whole) - tx.refundedTotal) : 0;
}
