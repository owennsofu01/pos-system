import { create } from "zustand";
import { persist } from "zustand/middleware";
import { Product } from "../types/domain";
import { CartLine, useCartStore } from "./cartStore";
import { useAuthStore } from "./authStore";

export interface HeldSale {
  id: string;
  heldAt: string;
  heldBy: string;
  customerName: string | null;
  customerId: number | null;
  discountInput: string;
  method: "cash" | "card" | "mobile_money";
  lines: CartLine[];
}

// Kept on this device, so a refresh or sign-out doesn't lose a waiting sale.
export const useHeldStore = create<{ sales: HeldSale[] }>()(persist(() => ({ sales: [] as HeldSale[] }), { name: "pos-held" }));

export function holdSale(customerName: string | null) {
  const cart = useCartStore.getState();
  if (!cart.lines.length) return;
  const sale: HeldSale = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    heldAt: new Date().toISOString(),
    heldBy: useAuthStore.getState().staff?.name ?? "",
    customerName, customerId: cart.customerId, discountInput: cart.discountInput, method: cart.method, lines: cart.lines
  };
  useHeldStore.setState(s => ({ sales: [...s.sales, sale] }));
  cart.clear();
}

export function removeHeld(id: string) {
  useHeldStore.setState(s => ({ sales: s.sales.filter(h => h.id !== id) }));
}

// Prices and stock may have moved on while the sale waited, and checkout uses
// today's, so the cart has to as well. Returns what changed.
export function resumeSale(sale: HeldSale, products: Product[]): string[] {
  const changes: string[] = [];
  const lines = sale.lines.flatMap(line => {
    if (line.manual) return [line];
    const p = products.find(x => x.id === line.productId);
    if (!p || p.qty < 1) { changes.push(`${line.name} is no longer available.`); return []; }
    if (p.price !== line.unit) changes.push(`The price of ${p.name} has changed.`);
    if (p.qty < line.qty) changes.push(`Only ${p.qty} of ${p.name} left.`);
    return [{ ...line, name: p.name, unit: p.price, qty: Math.min(line.qty, p.qty) }];
  });
  removeHeld(sale.id);
  useCartStore.setState({ lines, customerId: sale.customerId, discountInput: sale.discountInput, method: sale.method, tendered: "" });
  return changes;
}
