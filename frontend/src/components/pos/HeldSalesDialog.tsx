import { Product } from "../../types/domain";
import { useCartStore } from "../../store/cartStore";
import { HeldSale, holdSale, removeHeld, resumeSale, useHeldStore } from "../../store/heldStore";
import { toast } from "../../store/toastStore";
import { formatMoney } from "../../utils/money";
import { plural } from "../../utils/labels";
import { Button } from "../ui/Button";
import { Dialog } from "../ui/Dialog";
import { EmptyState } from "../ui/States";

function heldTime(iso: string) {
  const d = new Date(iso);
  const time = d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  return d.toDateString() === new Date().toDateString() ? time : `${d.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}, ${time}`;
}

export function HeldSalesDialog({ products, currency, onClose }: { products: Product[]; currency: string; onClose: () => void }) {
  const sales = useHeldStore(s => s.sales);

  function resume(sale: HeldSale) {
    // Swap rather than lose whatever is being rung up now.
    const swapped = useCartStore.getState().lines.length > 0;
    if (swapped) holdSale(null);
    const changes = resumeSale(sale, products);
    if (changes.length) toast.warning(changes.join(" "));
    else toast.success(swapped ? "Sale resumed. The other one is now held." : "Sale resumed.");
    onClose();
  }

  function remove(sale: HeldSale) {
    removeHeld(sale.id);
    toast.success("Held sale deleted.", { label: "Undo", run: () => useHeldStore.setState(s => ({ sales: [...s.sales, sale] })) });
  }

  return (
    <Dialog title="Held sales" onClose={onClose} width={480}>
      {sales.length === 0 ? <EmptyState title="No sales on hold" /> : (
        <ul className="max-h-[60dvh] overflow-y-auto">
          {sales.map(s => {
            const what = s.lines.map(l => l.name).join(", ");
            return (
              <li key={s.id} className="py-3 border-b border-divider/60 last:border-0">
                <div className="flex justify-between gap-3 font-medium">
                  <span className="min-w-0 truncate">{s.customerName ?? plural(s.lines.reduce((a, l) => a + l.qty, 0), "item")}</span>
                  <span className="flex-none">{formatMoney(s.lines.reduce((a, l) => a + l.unit * l.qty, 0), currency)}</span>
                </div>
                <p className="text-[13px] text-muted truncate">{what}</p>
                <div className="mt-2 flex items-center gap-2">
                  <span className="mr-auto text-[13px] text-muted">{heldTime(s.heldAt)}, {s.heldBy}</span>
                  <Button variant="ghost" className="!text-danger" aria-label={`Delete held sale: ${what}`} onClick={() => remove(s)}>Delete</Button>
                  <Button variant="primary" aria-label={`Resume held sale: ${what}`} onClick={() => resume(s)}>Resume</Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <p className="mt-3 text-[13px] text-muted">Held sales stay on this device. Stock isn’t set aside for them.</p>
    </Dialog>
  );
}
