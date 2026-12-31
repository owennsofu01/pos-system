import { useState } from "react";
import { Link } from "react-router-dom";
import { Product, Transaction } from "../types/domain";
import { productsService } from "../services/products.service";
import { customersService } from "../services/customers.service";
import { useSettings } from "../hooks/useSettings";
import { useLoad } from "../hooks/useLoad";
import { cashService } from "../services/cash.service";
import { useHeldStore } from "../store/heldStore";
import { useCartStore } from "../store/cartStore";
import { refreshStock } from "../store/stockStore";
import { dismissWarnings, toast } from "../store/toastStore";
import { ProductGrid } from "../components/pos/ProductGrid";
import { CartPanel } from "../components/pos/CartPanel";
import { HeldSalesDialog } from "../components/pos/HeldSalesDialog";
import { CustomerFormDialog } from "../components/customers/CustomerFormDialog";
import { Button } from "../components/ui/Button";
import { ReceiptDialog } from "../components/receipts/ReceiptDialog";
import { ErrorState } from "../components/ui/States";
import { computeTotals } from "../utils/pricing";
import { formatMoney } from "../utils/money";
import { plural } from "../utils/labels";
import { cn } from "../utils/cn";
import { Notice } from "../components/ui/Notice";

export function PosPage() {
  const { settings } = useSettings();
  const products = useLoad(productsService.list);
  const customers = useLoad(customersService.list);
  const [receipt, setReceipt] = useState<Transaction | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [customerDraft, setCustomerDraft] = useState<string | null>(null);
  const [showHeld, setShowHeld] = useState(false);
  const held = useHeldStore(s => s.sales);
  const till = useLoad(cashService.current);
  const cart = useCartStore();

  const count = cart.count();
  const { total } = computeTotals(cart.lines, cart.discountInput, settings.taxRate);

  function add(p: Product) {
    if (p.qty === 0) { toast.error(`${p.name} is out of stock.`); return; }
    const inCart = cart.lines.find(l => l.id === p.id)?.qty ?? 0;
    if (inCart >= p.qty) { toast.error(`Only ${p.qty} of ${p.name} in stock.`); return; }
    cart.addProduct(p);
  }

  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_360px] xl:grid-cols-[minmax(0,1fr)_400px]">
      <div className={cn("px-4 sm:px-6 py-5 lg:py-7", count > 0 && "pb-24 lg:pb-7")}>
        {!till.loading && !till.error && !till.data && (
          <Notice tone="warn" className="mb-4 !py-1 flex flex-wrap items-center justify-between gap-x-4">
            Your till isn’t open, so cash sales won’t be in your cash-up.
            <Link to="/cash-up" className="font-semibold min-h-10 inline-flex items-center underline">Open till</Link>
          </Notice>
        )}
        {products.data ? (
          <ProductGrid products={products.data} currency={settings.currency} lowStock={settings.lowStockThreshold} onAdd={add}
            actions={held.length > 0 && <Button onClick={() => setShowHeld(true)}>Held sales · {held.length}</Button>} />
        ) : products.error ? (
          <ErrorState message={products.error} onRetry={products.reload} />
        ) : (
          <div role="status" aria-label="Loading products" className="grid gap-3 grid-cols-2 sm:grid-cols-[repeat(auto-fill,minmax(170px,1fr))]">
            {Array.from({ length: 12 }, (_, i) => <div key={i} className="skeleton h-[124px]" />)}
          </div>
        )}
      </div>

      <CartPanel
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        products={products.data ?? []}
        customers={customers.data ?? []}
        settings={settings}
        onAddCustomer={setCustomerDraft}
        onHeld={() => { setCartOpen(false); toast.success("Sale held. Find it under Held sales."); }}
        onCharged={tx => { setCartOpen(false); setReceipt(tx); products.reload(); refreshStock(); customers.reload(); }}
      />

      {count > 0 && !cartOpen && (
        <button type="button" onClick={() => { dismissWarnings(); setCartOpen(true); }}
          className="lg:hidden fixed z-20 inset-x-3 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] min-h-14 px-5 rounded-lg bg-accent text-white font-semibold flex items-center justify-between shadow-overlay active:bg-accent-800">
          <span>View cart · {plural(count, "item")}</span><span className="text-lg">{formatMoney(total, settings.currency)}</span>
        </button>
      )}

      {showHeld && products.data && <HeldSalesDialog products={products.data} currency={settings.currency} onClose={() => setShowHeld(false)} />}
      {customerDraft !== null && (
        <CustomerFormDialog typed={customerDraft} onClose={() => setCustomerDraft(null)}
          onSaved={c => { setCustomerDraft(null); customers.setData([...(customers.data ?? []), c]); cart.setCustomerId(c.id); toast.success(`${c.name} added to the sale.`); }} />
      )}

      {receipt && <ReceiptDialog tx={receipt} settings={settings} customers={customers.data ?? []} onClose={() => setReceipt(null)} justCharged />}
    </div>
  );
}
