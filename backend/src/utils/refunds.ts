import { Transaction } from "../types/domain";
import { round2 } from "./money";

export interface RefundQty { lineId: number; qty: number }
export interface RefundAmounts { amount: number; discount: number; tax: number; points: number; complete: boolean }

// A refund's share of the discount, tax and points is worked out from
// everything returned so far, then what was already given back is taken off.
// That way several part refunds always add up to exactly what was paid.
export function refundAmounts(tx: Transaction, returning: RefundQty[]): RefundAmounts {
  const now = new Map(returning.map(r => [r.lineId, r.qty]));
  const value = (qty: (l: Transaction["lines"][number]) => number) => tx.lines.reduce((a, l) => a + l.unitPrice * qty(l), 0);
  const complete = tx.lines.every(l => l.refundedQty + (now.get(l.id!) ?? 0) === l.qty);
  const whole = value(l => l.qty);
  const share = (part: number) => (whole > 0 ? part / whole : 0);
  const before = share(value(l => l.refundedQty));
  const after = complete ? 1 : share(value(l => l.refundedQty + (now.get(l.id!) ?? 0)));
  return {
    amount: round2(round2(tx.total * after) - tx.refundedTotal),
    discount: round2(round2(tx.discount * after) - tx.refundedDiscount),
    tax: round2(round2(tx.tax * after) - tx.refundedTax),
    points: Math.round(tx.pointsEarned * after) - Math.round(tx.pointsEarned * before),
    complete
  };
}

// The sale as it stands after refunds, which is what reports should count.
export function netOfRefunds(tx: Transaction): Transaction {
  if (tx.refundedTotal === 0 && tx.lines.every(l => l.refundedQty === 0)) return tx;
  const lines = tx.lines.map(l => ({ ...l, qty: l.qty - l.refundedQty })).filter(l => l.qty > 0);
  return {
    ...tx, lines,
    subtotal: round2(lines.reduce((a, l) => a + l.unitPrice * l.qty, 0)),
    total: round2(tx.total - tx.refundedTotal),
    discount: round2(tx.discount - tx.refundedDiscount),
    tax: round2(tx.tax - tx.refundedTax)
  };
}
