import { Navigate, Outlet } from "react-router-dom";
import { Sidebar } from "./Sidebar";
import { MobileNav } from "./MobileNav";
import { StockWatcher } from "../stock/StockAlerts";
import { useSettings } from "../../hooks/useSettings";
import { useAuth } from "../../hooks/useAuth";
import { useCartStore } from "../../store/cartStore";

export function AppLayout() {
  const { settings } = useSettings();
  const { staff } = useAuth();
  const cartCount = useCartStore(s => s.lines.reduce((a, l) => a + l.qty, 0));

  if (staff?.mustChangePassword) return <Navigate to="/change-password" replace />;

  return (
    <div className="flex min-h-dvh">
      <Sidebar businessName={settings.businessName} cartCount={cartCount} />
      <main className="flex-1 min-w-0 pb-[calc(4rem+env(safe-area-inset-bottom))] lg:pb-0">
        <Outlet />
      </main>
      {staff && <StockWatcher key={staff.id} />}
      <MobileNav cartCount={cartCount} />
    </div>
  );
}
