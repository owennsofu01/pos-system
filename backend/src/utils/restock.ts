import { Product } from "../types/domain";

export interface RestockItem {
  id: number; name: string; sku: string; stock: number; sold30: number;
  daysLeft: number | null; // null when it hasn't sold lately
  order: number; reason: string;
}

const WINDOW_DAYS = 30;  // how far back sales are counted
const COVER_DAYS = 30;   // how long an order should last
const URGENT_DAYS = 7;   // list a product early if it will run out this soon

// Reorder quantities are plain arithmetic, never left to the AI.
// `tradingDays` stops a shop that opened last week being averaged over a month.
export function restockList(products: Product[], sold30: Map<number, number>, lowStock: number, tradingDays: number): RestockItem[] {
  const days = Math.min(WINDOW_DAYS, Math.max(7, tradingDays));
  return products.flatMap(p => {
    const sold = sold30.get(p.id) ?? 0;
    const perDay = sold / days;
    const daysLeft = perDay > 0 ? Math.floor(p.qty / perDay) : null;
    if (p.qty > lowStock && (daysLeft === null || daysLeft > URGENT_DAYS)) return [];
    const target = perDay > 0 ? Math.ceil(perDay * COVER_DAYS) + lowStock : lowStock * 2;
    const reason = perDay > 0
      ? `Sold ${sold} in the last ${days} days. Covers about ${COVER_DAYS} more.`
      : `No sales in the last ${days} days. Tops up to ${target}.`;
    return [{ id: p.id, name: p.name, sku: p.sku, stock: p.qty, sold30: sold, daysLeft, order: Math.max(1, target - p.qty), reason }];
  }).sort((a, b) => (a.stock > 0 ? 1 : 0) - (b.stock > 0 ? 1 : 0) || (a.daysLeft ?? 999) - (b.daysLeft ?? 999) || a.name.localeCompare(b.name));
}
