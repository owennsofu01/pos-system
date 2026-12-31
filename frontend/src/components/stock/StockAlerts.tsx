import { useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { canSeeStock, refreshStock, useStockStore } from "../../store/stockStore";
import { plural } from "../../utils/labels";
import { cn } from "../../utils/cn";
import { Dialog } from "../ui/Dialog";
import { Icon } from "../ui/Icon";
import { Tag } from "../ui/Tag";
import { EmptyState } from "../ui/States";

const CHECK_EVERY_MS = 60_000;

// Mounted once in the layout: checks stock in the background and shows the list.
export function StockWatcher() {
  const { can } = useAuth();
  const { alerts, open, setOpen } = useStockStore();

  useEffect(() => {
    const check = () => { if (document.visibilityState === "visible") void refreshStock(); };
    check();
    const timer = setInterval(check, CHECK_EVERY_MS);
    document.addEventListener("visibilitychange", check);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", check); };
  }, []);

  if (!open) return null;
  return (
    <Dialog title="Stock alerts" onClose={() => setOpen(false)}>
      {alerts.length === 0 ? <EmptyState title="Nothing is running low" /> : (
        <ul className="max-h-[55dvh] overflow-y-auto">
          {alerts.map(p => (
            <li key={p.id} className="flex items-center justify-between gap-3 py-2.5 border-b border-divider/60 last:border-0">
              <span className="min-w-0"><span className="block font-medium">{p.name}</span><span className="block text-[13px] text-muted">{p.sku}</span></span>
              <Tag tone={p.qty <= 0 ? "danger" : "warn"}>{p.qty <= 0 ? "Out of stock" : `${p.qty} left`}</Tag>
            </li>
          ))}
        </ul>
      )}
      {alerts.length > 0 && can("inventory") && <Link to="/inventory?low=1" onClick={() => setOpen(false)} className="btn btn-primary w-full mt-4">Open in inventory</Link>}
    </Dialog>
  );
}

export function StockBell({ wide, className }: { wide?: boolean; className?: string }) {
  useAuth(); // re-render when the signed-in role changes
  const { alerts, setOpen } = useStockStore();
  if (!canSeeStock()) return null;
  const count = alerts.length;
  const badge = count > 0 && (
    <span aria-hidden="true" className={cn("min-w-5 px-1 text-center text-[11px] leading-5 font-semibold rounded-full text-white", alerts.some(p => p.qty <= 0) ? "bg-danger" : "bg-warn", !wide && "absolute top-0 right-0")}>{count}</span>
  );
  return (
    <button type="button" aria-haspopup="dialog" aria-label={count ? `Stock alerts: ${plural(count, "product")}` : "Stock alerts"} onClick={() => setOpen(true)}
      className={cn(wide ? "flex items-center gap-3 min-h-11 px-3 rounded-md font-medium text-left hover:bg-bg" : "relative w-11 h-11 grid place-items-center rounded-md hover:bg-divider/60", className)}>
      <Icon name="bell" />
      {wide && <span className="flex-1">Stock alerts</span>}
      {badge}
    </button>
  );
}
