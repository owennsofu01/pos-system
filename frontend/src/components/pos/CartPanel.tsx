import { FormEvent, useEffect, useState } from "react";
import { Customer, PaymentMethod, Product, Settings, Transaction } from "../../types/domain";
import { CartLine, useCartStore } from "../../store/cartStore";
import { holdSale } from "../../store/heldStore";
import { toast } from "../../store/toastStore";
import { computeTotals, discountPercent } from "../../utils/pricing";
import { currencyFor, formatMoney } from "../../utils/money";
import { errorText } from "../../utils/errorText";
import { METHOD_LABELS, plural } from "../../utils/labels";
import { transactionsService } from "../../services/transactions.service";
import { Button } from "../ui/Button";
import { Field, Input, SearchInput } from "../ui/Input";
import { Icon } from "../ui/Icon";
import { EmptyState } from "../ui/States";
import { cn } from "../../utils/cn";

const METHODS: PaymentMethod[] = ["cash", "card", "mobile_money"];
type Drawer = "customer" | "discount" | "manual" | null;

function matchProduct(products: Product[], text: string): Product | undefined {
  const t = text.trim().toLowerCase();
  if (!t) return undefined;
  return products.find(p => p.sku.toLowerCase() === t || p.name.toLowerCase() === t)
    ?? products.find(p => p.sku.toLowerCase().startsWith(t) || p.name.toLowerCase().startsWith(t));
}

// Beside the products on large screens; a full-screen sheet below that.
export function CartPanel({ open, onClose, products, customers, settings, onCharged, onAddCustomer, onHeld }: {
  open: boolean; onClose: () => void; products: Product[]; customers: Customer[]; settings: Settings; onCharged: (tx: Transaction) => void;
  onAddCustomer: (typed: string) => void; onHeld: () => void;
}) {
  const cart = useCartStore();
  const [drawer, setDrawer] = useState<Drawer>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [open]);

  const currency = currencyFor(settings.currency);
  const money = (n: number) => formatMoney(n, settings.currency);
  const empty = cart.lines.length === 0;
  const totals = computeTotals(cart.lines, cart.discountInput, settings.taxRate);
  const tendered = Number(cart.tendered) || 0;
  const isCash = cart.method === "cash";
  const short = !empty && isCash && tendered + 0.001 < totals.total;
  const customer = customers.find(c => c.id === cart.customerId);
  const percent = discountPercent(cart.discountInput);

  const toggle = (d: Drawer) => setDrawer(cur => (cur === d ? null : d));

  function increase(line: CartLine) {
    const cap = line.productId ? products.find(p => p.id === line.productId)?.qty : 99;
    if (cap !== undefined && line.qty >= cap) toast.error(line.manual ? "99 is the most you can add to one line." : `Only ${cap} of ${line.name} in stock.`);
    else cart.step(line.id, 1, cap);
  }

  function clearCart() {
    const { lines, customerId, discountInput, method, tendered } = cart;
    cart.clear();
    setError("");
    toast.success("Sale cleared.", { label: "Undo", run: () => useCartStore.setState({ lines, customerId, discountInput, method, tendered }) });
  }

  function hold() {
    holdSale(customer?.name ?? null);
    setDrawer(null);
    setError("");
    onHeld();
  }

  async function charge() {
    setError("");
    setBusy(true);
    try {
      const tx = await transactionsService.checkout({
        lines: cart.toApiLines(),
        discountInput: cart.discountInput,
        method: cart.method,
        tendered: isCash ? tendered : undefined,
        customerId: cart.customerId
      });
      cart.clear();
      setDrawer(null);
      onCharged(tx);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <aside
      aria-label="Cart"
      className={cn(
        "bg-surface flex-col overflow-y-auto lg:flex lg:sticky lg:top-0 lg:h-dvh lg:border-l lg:border-divider lg:z-auto",
        open ? "flex fixed inset-0 z-40 lg:inset-auto" : "hidden"
      )}
    >
      <div className="flex-none flex items-center gap-1 pl-2 lg:pl-5 pr-3 pt-3 lg:pt-5 pb-2">
        <button type="button" aria-label="Back to products" onClick={onClose} className="lg:hidden w-11 h-11 grid place-items-center rounded-md hover:bg-bg"><Icon name="back" /></button>
        <h2 className="text-lg mr-auto">Cart{!empty && <span className="font-normal text-muted text-sm"> · {plural(cart.count(), "item")}</span>}</h2>
        {!empty && <Button variant="ghost" onClick={hold} disabled={busy}>Hold</Button>}
        {!empty && <Button variant="ghost" onClick={clearCart} disabled={busy}>Clear</Button>}
      </div>

      <div className="flex-none flex gap-2 px-4 lg:px-5 pb-3 border-b border-divider">
        <DrawerButton active={drawer === "customer"} filled={!!customer} onClick={() => toggle("customer")}>{customer ? customer.name : "Customer"}</DrawerButton>
        <DrawerButton active={drawer === "discount"} filled={percent > 0} onClick={() => toggle("discount")}>{percent > 0 ? `${percent}% off` : "Discount"}</DrawerButton>
        <DrawerButton active={drawer === "manual"} onClick={() => toggle("manual")}>Key in</DrawerButton>
      </div>

      <div className="flex-1 min-h-[160px] overflow-y-auto">
        {drawer && (
          <div className="px-4 lg:px-5 py-4 bg-bg border-b border-divider">
            {drawer === "customer" && <CustomerPicker customers={customers} onDone={() => setDrawer(null)} onAdd={typed => { setDrawer(null); onAddCustomer(typed); }} />}
            {drawer === "manual" && <ManualEntry products={products} money={money} />}
            {drawer === "discount" && (
              <form onSubmit={e => { e.preventDefault(); setDrawer(null); }} className="flex items-end gap-2">
                <Field label="Percent or code" className="flex-1" error={cart.discountInput.trim() && !percent && cart.discountInput.trim() !== "0" ? "That code isn’t valid." : undefined}>
                  <Input autoFocus placeholder="10 or SAVE10" value={cart.discountInput} onChange={e => cart.setDiscountInput(e.target.value)} />
                </Field>
                {cart.discountInput && <Button className="self-start mt-[26px]" onClick={() => cart.setDiscountInput("")}>Remove</Button>}
                <Button type="submit" className="self-start mt-[26px]">Done</Button>
              </form>
            )}
          </div>
        )}
        {empty ? (
          <EmptyState title="No items yet">Tap a product or scan its SKU to start.</EmptyState>
        ) : (
          <ul>
            {cart.lines.map(line => (
              <li key={line.id} className="px-4 lg:px-5 py-3 border-b border-divider/60 flex items-center gap-3">
                <div className="flex-1 min-w-0">
                  <div className="font-medium leading-snug">{line.name}</div>
                  <div className="text-[13px] text-muted">{money(line.unit)}{line.manual ? " · keyed in" : ""}</div>
                </div>
                <div className="flex items-center flex-none">
                  <button type="button" aria-label={line.qty === 1 ? `Remove ${line.name}` : `One less ${line.name}`} className="w-10 h-10 rounded-md border border-divider text-lg leading-none hover:bg-bg active:bg-divider" onClick={() => cart.step(line.id, -1)}>−</button>
                  <span className="w-9 text-center font-semibold">{line.qty}</span>
                  <button type="button" aria-label={`One more ${line.name}`} className="w-10 h-10 rounded-md border border-divider text-lg leading-none hover:bg-bg active:bg-divider" onClick={() => increase(line)}>+</button>
                </div>
                <div className="flex-none min-w-[68px] text-right font-semibold">{money(line.unit * line.qty)}</div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex-none px-4 lg:px-5 pt-3 pb-[calc(1rem+env(safe-area-inset-bottom))] border-t border-divider flex flex-col gap-3">
        <dl className="text-sm text-muted flex flex-col gap-0.5">
          <Row label="Subtotal" value={money(totals.subtotal)} />
          {totals.discount > 0 && <Row label={`Discount ${percent}%`} value={`−${money(totals.discount)}`} />}
          <Row label={`Tax ${settings.taxRate}%`} value={money(totals.tax)} />
        </dl>
        <div className="flex items-baseline justify-between">
          <span className="font-semibold">Total</span>
          <span className="text-3xl font-bold leading-none">{money(totals.total)}</span>
        </div>

        <div role="group" aria-label="Payment method" className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-bg">
          {METHODS.map(m => (
            <button key={m} type="button" aria-pressed={cart.method === m} onClick={() => cart.setMethod(m)}
              className={cn("min-h-10 px-1 rounded-md text-sm font-semibold transition-colors", cart.method === m ? "bg-ink text-white" : "text-ink hover:bg-divider/60")}>
              {METHOD_LABELS[m]}
            </button>
          ))}
        </div>

        {isCash && !empty && (
          <div>
            <div className="flex items-end gap-1.5">
              <Field label="Cash received" className="flex-1">
                <Input type="number" inputMode="decimal" min={0} step="any" placeholder="0" value={cart.tendered} onChange={e => cart.setTendered(e.target.value)} />
              </Field>
              <Button className="!px-2.5" onClick={() => cart.setTendered(String(totals.total))}>Exact</Button>
              {currency.quick.map(q => <Button key={q} className="!px-2.5" onClick={() => cart.setTendered(String(q))}>{q >= 1000 ? `${q / 1000}k` : q}</Button>)}
            </div>
            <p aria-live="polite" className="mt-1.5 text-sm flex justify-between">
              {short ? <><span className="text-muted">Still to pay</span><span className="font-semibold text-warn">{money(totals.total - tendered)}</span></>
                : <><span className="text-muted">Change due</span><span className="font-semibold text-good">{money(tendered - totals.total)}</span></>}
            </p>
          </div>
        )}

        {error && <p role="alert" className="px-3 py-2 rounded-md text-sm bg-danger-100 text-danger">{error}</p>}

        <Button variant="primary" className="!min-h-[52px] text-lg" disabled={empty || short} loading={busy} onClick={charge}>
          {busy ? "Charging…" : empty ? "Charge" : `Charge ${money(totals.total)}`}
        </Button>
      </div>
    </aside>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return <div className="flex justify-between"><dt>{label}</dt><dd className="text-ink">{value}</dd></div>;
}

function DrawerButton({ active, filled, onClick, children }: { active: boolean; filled?: boolean; onClick: () => void; children: string }) {
  return (
    <button type="button" aria-expanded={active} onClick={onClick}
      className={cn("btn flex-1 min-w-0 !px-2", active ? "bg-ink text-white" : filled ? "bg-accent-100 text-accent-700 border-accent-300" : "btn-secondary")}>
      <span className="truncate">{children}</span>
    </button>
  );
}

function CustomerPicker({ customers, onDone, onAdd }: { customers: Customer[]; onDone: () => void; onAdd: (typed: string) => void }) {
  const { customerId, setCustomerId } = useCartStore();
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const results = customers.filter(c => !q || c.name.toLowerCase().includes(q) || c.phone.includes(q));
  const pick = (id: number | null) => { setCustomerId(id); onDone(); };
  const row = "flex justify-between items-center gap-3 w-full min-h-11 px-3 text-left text-sm border-b border-divider/60 last:border-0 hover:bg-bg";

  return (
    <div className="flex flex-col gap-2">
      <SearchInput autoFocus placeholder="Name or phone" value={query} onChange={e => setQuery(e.target.value)} />
      <div className="panel max-h-52 overflow-y-auto">
        {customerId !== null && <button type="button" className={cn(row, "text-danger font-medium")} onClick={() => pick(null)}>Remove customer</button>}
        {results.map(c => (
          <button key={c.id} type="button" className={cn(row, c.id === customerId && "bg-accent-100")} onClick={() => pick(c.id)}>
            <span className="font-medium">{c.name}</span><span className="text-muted">{c.points} pts</span>
          </button>
        ))}
        {results.length === 0 && <p className="p-3 text-sm text-muted">No customers found.</p>}
      </div>
      <Button className="self-start" onClick={() => onAdd(query.trim())}>Add new customer</Button>
    </div>
  );
}

function ManualEntry({ products, money }: { products: Product[]; money: (n: number) => string }) {
  const cart = useCartStore();
  const [code, setCode] = useState("");
  const [price, setPrice] = useState("");
  const [qty, setQty] = useState("1");
  const [error, setError] = useState("");
  const hit = matchProduct(products, code);

  function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    const n = Math.max(1, Math.floor(Number(qty) || 1));
    if (!code.trim()) { setError("Enter a SKU or description."); return; }
    if (hit) {
      const inCart = cart.lines.find(l => l.id === hit.id)?.qty ?? 0;
      if (inCart + n > hit.qty) { setError(`Only ${hit.qty} of ${hit.name} in stock${inCart ? `, ${inCart} already in the cart` : ""}.`); return; }
      cart.addProduct(hit, n);
    } else {
      if (!(Number(price) > 0)) { setError("This isn’t in the catalog, so it needs a price."); return; }
      cart.addManual(code.trim(), Number(price), n);
    }
    toast.success(`Added ${n} × ${hit?.name ?? code.trim()}.`);
    setCode(""); setPrice(""); setQty("1");
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <Field label="SKU or description" error={error} hint={hit ? `${hit.name}, ${hit.qty} in stock` : code.trim() ? "Not in the catalog. Stock won’t be tracked." : undefined}>
        <Input autoFocus value={code} onChange={e => setCode(e.target.value)} />
      </Field>
      <div className="flex items-end gap-2">
        <Field label="Price" className="flex-1">
          <Input type={hit ? "text" : "number"} inputMode="decimal" min={0} step="any" disabled={!!hit} value={hit ? money(hit.price) : price} onChange={e => setPrice(e.target.value)} />
        </Field>
        <Field label="Qty" className="w-16"><Input type="number" inputMode="numeric" min={1} value={qty} onChange={e => setQty(e.target.value)} /></Field>
        <Button type="submit">Add</Button>
      </div>
    </form>
  );
}
