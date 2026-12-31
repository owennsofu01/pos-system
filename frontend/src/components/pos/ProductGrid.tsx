import { FormEvent, ReactNode, useMemo, useState } from "react";
import { Product } from "../../types/domain";
import { useCartStore } from "../../store/cartStore";
import { toast } from "../../store/toastStore";
import { StockBell } from "../stock/StockAlerts";
import { SearchInput } from "../ui/Input";
import { ChoiceChips } from "../ui/ChoiceChips";
import { EmptyState } from "../ui/States";
import { Button } from "../ui/Button";
import { formatMoney } from "../../utils/money";
import { cn } from "../../utils/cn";

// Tiles are tinted by category so staff can find a section without reading.
const TINTS = ["bg-[#e4edf6]", "bg-[#f6ebd9]", "bg-[#e3f0e4]", "bg-[#f5e4e6]", "bg-[#ebe7f4]", "bg-[#dff0f1]"];

export function ProductGrid({ products, currency, lowStock, onAdd, actions }: { products: Product[]; currency: string; lowStock: number; onAdd: (p: Product) => void; actions?: ReactNode }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const lines = useCartStore(s => s.lines);

  const categories = useMemo(() => Array.from(new Set(products.map(p => p.category))).sort(), [products]);
  const q = query.trim().toLowerCase();
  const grid = products.filter(p =>
    (!q || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q)) && (category === "All" || p.category === category)
  );

  // Scanners type the SKU and press Enter.
  function submit(e: FormEvent) {
    e.preventDefault();
    if (!q) return;
    const hit = products.find(p => p.sku.toLowerCase() === q) ?? (grid.length === 1 ? grid[0] : null);
    if (hit) { onAdd(hit); setQuery(""); }
    else if (grid.length === 0) toast.error(`No product matches “${query.trim()}”.`);
  }

  return (
    <div className="flex flex-col gap-4">
      <header className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl mr-auto">New sale</h1>
        {actions}
        <StockBell className="lg:hidden" />
        <form onSubmit={submit} className="w-full sm:w-80">
          <SearchInput placeholder="Search or scan SKU" value={query} onChange={e => setQuery(e.target.value)} />
        </form>
      </header>

      <ChoiceChips scroll label="Category" options={["All", ...categories]} value={category} onChange={setCategory} />

      {grid.length === 0 ? (
        <EmptyState title="No matching products">
          <Button className="mt-3" onClick={() => { setQuery(""); setCategory("All"); }}>Clear search</Button>
        </EmptyState>
      ) : (
        <div className="grid gap-2 sm:gap-3 grid-cols-2 sm:grid-cols-[repeat(auto-fill,minmax(170px,1fr))]">
          {grid.map(p => {
            const inCart = lines.find(l => l.id === p.id)?.qty ?? 0;
            const out = p.qty === 0;
            return (
              <button
                key={p.id}
                type="button"
                disabled={out}
                onClick={() => onAdd(p)}
                className={cn(
                  "relative flex flex-col min-h-[124px] p-3.5 rounded-lg text-left border-2 transition",
                  out ? "bg-transparent border-divider text-muted cursor-not-allowed" : cn(TINTS[categories.indexOf(p.category) % TINTS.length], "active:scale-[0.97]"),
                  !out && (inCart ? "border-accent" : "border-transparent hover:border-accent-300")
                )}
              >
                <span className={cn("font-semibold leading-snug", inCart > 0 && "pr-7")}>{p.name}</span>
                <span className="text-xs text-muted mt-0.5">{p.sku}</span>
                <span className="mt-auto pt-3 flex items-end justify-between gap-2">
                  <span className="text-lg leading-none font-semibold">{formatMoney(p.price, currency)}</span>
                  {(out || p.qty <= lowStock) && <span className={cn("text-xs font-medium", !out && "text-warn")}>{out ? "Out of stock" : `${p.qty} left`}</span>}
                </span>
                {inCart > 0 && <span key={inCart} aria-label={`${inCart} in cart`} className="absolute top-2 right-2 min-w-6 px-1.5 text-center text-xs leading-6 font-bold rounded-full bg-accent text-white animate-rise">{inCart}</span>}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
