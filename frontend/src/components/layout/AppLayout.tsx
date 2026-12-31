import { Outlet } from "react-router-dom";
import { Sidebar } from "./Sidebar";
import { MobileNav } from "./MobileNav";
import { useSettings } from "../../hooks/useSettings";
import { useCartStore } from "../../store/cartStore";

export function AppLayout() {
  const { settings } = useSettings();
  const cartCount = useCartStore(s => s.lines.reduce((a, l) => a + l.qty, 0));

  return (
    <div className="flex min-h-dvh">
      <Sidebar businessName={settings.businessName} cartCount={cartCount} />
      <main className="flex-1 min-w-0 pb-[calc(4rem+env(safe-area-inset-bottom))] lg:pb-0">
        <Outlet />
      </main>
      <MobileNav cartCount={cartCount} />
    </div>
  );
}
