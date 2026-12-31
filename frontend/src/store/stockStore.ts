import { create } from "zustand";
import { Product } from "../types/domain";
import { productsService } from "../services/products.service";
import { settingsService } from "../services/settings.service";
import { useSettingsStore } from "../hooks/useSettings";
import { useAuthStore } from "./authStore";
import { toast } from "./toastStore";
import { canAccess } from "../utils/roles";

interface StockState { alerts: Product[]; open: boolean; setOpen: (open: boolean) => void }

export const useStockStore = create<StockState>(set => ({ alerts: [], open: false, setOpen: open => set({ open }) }));

// Remembers what has been announced (1 = low, 2 = out) so a reload doesn't
// repeat it. Cleared on sign-out, so each sign-in starts with a summary.
const SEEN_KEY = "pos-stock-seen";
type Seen = Record<number, 1 | 2>;

function readSeen(): Seen {
  try { return JSON.parse(localStorage.getItem(SEEN_KEY) ?? "{}"); } catch { return {}; }
}

export const canSeeStock = () => {
  const role = useAuthStore.getState().staff?.role;
  return !!role && (canAccess(role, "pos") || canAccess(role, "products"));
};

let latest = 0;

// Call after anything that changes stock. Failures are ignored: the next check
// is at most a minute away and the page itself reports its own errors.
export async function refreshStock(): Promise<void> {
  if (!canSeeStock()) return;
  const call = ++latest;
  try {
    const [products, settings] = await Promise.all([productsService.list(), settingsService.get()]);
    if (call !== latest || !canSeeStock()) return;
    useSettingsStore.setState({ settings });

    const alerts = products.filter(p => p.qty <= settings.lowStockThreshold).sort((a, b) => a.qty - b.qty || a.name.localeCompare(b.name));
    const before = readSeen();
    const worse = alerts.filter(p => (p.qty <= 0 ? 2 : 1) > (before[p.id] ?? 0));
    localStorage.setItem(SEEN_KEY, JSON.stringify(Object.fromEntries(alerts.map(p => [p.id, p.qty <= 0 ? 2 : 1]))));
    useStockStore.setState({ alerts });

    if (worse.length === 0) return;
    const [first] = worse;
    const message = worse.length > 1 ? `${worse.length} products need restocking.`
      : first.qty <= 0 ? `${first.name} is out of stock.` : `${first.name} is running low: ${first.qty} left.`;
    toast.warning(message, { label: "View", run: () => useStockStore.getState().setOpen(true) });
  } catch { /* see above */ }
}

useAuthStore.subscribe((now, prev) => {
  if (prev.staff && !now.staff) {
    localStorage.removeItem(SEEN_KEY);
    useStockStore.setState({ alerts: [], open: false });
  }
});
