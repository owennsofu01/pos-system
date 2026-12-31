import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { canSeeStock, refreshStock, useStockStore } from "../../store/stockStore";
import { useLoad } from "../../hooks/useLoad";
import { aiService } from "../../services/ai.service";
import { toast } from "../../store/toastStore";
import { Product, RestockItem } from "../../types/domain";
import { errorText } from "../../utils/errorText";
import { plural } from "../../utils/labels";
import { cn } from "../../utils/cn";
import { Button } from "../ui/Button";
import { Dialog } from "../ui/Dialog";
import { Icon } from "../ui/Icon";
import { Tag } from "../ui/Tag";
import { EmptyState } from "../ui/States";
import { Notice } from "../ui/Notice";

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

  return open ? <AlertsDialog alerts={alerts} canOrder={can("inventory")} onClose={() => setOpen(false)} /> : null;
}

function AlertsDialog({ alerts, canOrder, onClose }: { alerts: Product[]; canOrder: boolean; onClose: () => void }) {
  const { data: restock, error } = useLoad<RestockItem[]>(() => (canOrder ? aiService.restock() : Promise.resolve([])));
  const [advice, setAdvice] = useState("");
  const [asking, setAsking] = useState(false);

  // Products selling fast enough to run out soon are listed before they're low.
  const soon = (restock ?? []).filter(r => !alerts.some(p => p.id === r.id));
  const rows = [
    ...alerts.map(p => ({ id: p.id, name: p.name, qty: p.qty, order: restock?.find(r => r.id === p.id) })),
    ...soon.map(r => ({ id: r.id, name: r.name, qty: r.stock, order: r }))
  ];

  async function getAdvice() {
    setAsking(true);
    try { setAdvice((await aiService.restockAdvice()).advice); }
    catch (err) { toast.error(errorText(err)); }
    finally { setAsking(false); }
  }

  return (
    <Dialog title="Stock alerts" onClose={onClose} width={480}>
      {rows.length === 0 ? <EmptyState title="Nothing is running low" /> : (
        <ul className="max-h-[50dvh] overflow-y-auto">
          {rows.map(r => (
            <li key={r.id} className="flex items-start justify-between gap-3 py-2.5 border-b border-divider/60 last:border-0">
              <span className="min-w-0"><span className="block font-medium">{r.name}</span>{r.order && <span className="block text-[13px] text-muted">{r.order.reason}</span>}</span>
              <span className="flex-none flex flex-col items-end gap-1">
                <Tag tone={r.qty <= 0 ? "danger" : "warn"}>{r.qty <= 0 ? "Out of stock" : `${r.qty} left`}</Tag>
                {r.order && <span className="text-sm font-semibold">Order {r.order.order}</span>}
              </span>
            </li>
          ))}
        </ul>
      )}
      {error && <Notice className="mt-3">Order suggestions didn’t load. {error}</Notice>}
      {advice && <div className="mt-3 px-3.5 py-2.5 rounded-lg bg-bg text-sm"><p className="whitespace-pre-line">{advice}</p><p className="mt-1 text-muted">Written by AI.</p></div>}
      {rows.length > 0 && canOrder && (
        <div className="grid grid-cols-2 gap-2 mt-4">
          <Button loading={asking} disabled={!restock?.length} onClick={getAdvice}>What’s urgent?</Button>
          <Link to="/inventory?low=1" onClick={onClose} className="btn btn-primary">Open inventory</Link>
        </div>
      )}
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
