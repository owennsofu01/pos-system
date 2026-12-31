import { useSearchParams } from "react-router-dom";
import { Product } from "../types/domain";
import { inventoryService } from "../services/inventory.service";
import { useSettings } from "../hooks/useSettings";
import { useLoad } from "../hooks/useLoad";
import { refreshStock } from "../store/stockStore";
import { toast } from "../store/toastStore";
import { formatMoney } from "../utils/money";
import { formatClock } from "../utils/format";
import { errorText } from "../utils/errorText";
import { capitalize, plural } from "../utils/labels";
import { Page } from "../components/ui/Page";
import { Panel } from "../components/ui/Panel";
import { Table } from "../components/ui/Table";
import { Tag } from "../components/ui/Tag";
import { Button } from "../components/ui/Button";
import { ErrorState, LoadingRows } from "../components/ui/States";
import { cn } from "../utils/cn";

export function InventoryPage() {
  const { settings } = useSettings();
  const stock = useLoad(inventoryService.rows);
  const log = useLoad(inventoryService.log);
  const [params, setParams] = useSearchParams();
  const lowOnly = params.has("low");

  const threshold = stock.data?.lowStockThreshold ?? settings.lowStockThreshold;
  const products = stock.data?.products ?? [];
  const low = products.filter(p => p.qty <= threshold);
  const rows = lowOnly ? low : products;

  // The count moves at once and is put back if the server refuses.
  const nudge = (id: number, delta: number) =>
    stock.setData(d => d && { ...d, products: d.products.map(p => (p.id === id ? { ...p, qty: p.qty + delta } : p)) });

  async function adjust(p: Product, delta: number) {
    nudge(p.id, delta);
    try {
      await inventoryService.adjust(p.id, delta);
      log.reload();
      refreshStock();
    } catch (err) {
      nudge(p.id, -delta);
      toast.error(`${p.name} wasn’t changed. ${errorText(err)}`);
    }
  }

  return (
    <Page title="Inventory" actions={(low.length > 0 || lowOnly) && (
      <button type="button" onClick={() => setParams(lowOnly ? {} : { low: "1" }, { replace: true })} className={cn("btn", lowOnly ? "bg-ink text-white" : "bg-warn-100 text-warn")}>
        {lowOnly ? "Show all products" : `${plural(low.length, "product")} running low`}
      </button>
    )}>
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px] items-start">
        <Panel>
          {!stock.data ? (stock.error ? <ErrorState message={stock.error} onRetry={stock.reload} /> : <LoadingRows />) : (
            <Table stack>
              <thead><tr><th>Product</th><th>SKU</th><th className="!text-right">Value at cost</th><th className="!text-right">In stock</th></tr></thead>
              <tbody>
                {rows.map(p => (
                  <tr key={p.id}>
                    <td className="font-medium">{p.name} {p.qty === 0 ? <Tag tone="danger">Out</Tag> : p.qty <= threshold && <Tag tone="warn">Low</Tag>}</td>
                    <td data-label="SKU" className="text-muted">{p.sku}</td>
                    <td data-label="Value at cost" className="md:text-right text-muted">{formatMoney(p.qty * p.cost, settings.currency)}</td>
                    <td data-label="In stock">
                      <span className="flex items-center justify-end">
                        <Button aria-label={`Remove one ${p.name}`} className="w-10 !px-0 text-lg" disabled={p.qty === 0} onClick={() => adjust(p, -1)}>−</Button>
                        <span className="w-12 text-center font-semibold">{p.qty}</span>
                        <Button aria-label={`Add one ${p.name}`} className="w-10 !px-0 text-lg" onClick={() => adjust(p, 1)}>+</Button>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Panel>

        <Panel heading="Recent changes">
          {!log.data ? (log.error ? <ErrorState message={log.error} onRetry={log.reload} /> : <LoadingRows rows={4} />) : (
            <ul className="px-4 sm:px-5 pb-3 max-h-[60vh] overflow-y-auto text-sm">
              {log.data.length === 0 && <li className="pb-2 text-muted">No stock changes yet.</li>}
              {log.data.map(l => (
                <li key={l.id} className="flex justify-between gap-3 py-2.5 border-t border-divider/60">
                  <span className="min-w-0"><span className="block font-medium">{l.productName}</span><span className="block text-[13px] text-muted">{capitalize(l.type.replace("_", " "))} · {l.reference} · {formatClock(l.occurredAt)}</span></span>
                  <span className={cn("font-semibold", l.delta > 0 && "text-good")}>{l.delta > 0 ? `+${l.delta}` : `−${Math.abs(l.delta)}`}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </Page>
  );
}
