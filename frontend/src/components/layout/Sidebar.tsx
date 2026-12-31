import { Link, NavLink } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { StockBell } from "../stock/StockAlerts";
import { Button } from "../ui/Button";
import { Icon } from "../ui/Icon";
import { cn } from "../../utils/cn";
import { capitalize } from "../../utils/labels";
import { NAV_ITEMS } from "./nav";

export function Sidebar({ businessName, cartCount }: { businessName: string; cartCount: number }) {
  const { staff, can, logout } = useAuth();
  if (!staff) return null;

  return (
    <aside className="hidden lg:flex flex-col w-56 flex-none sticky top-0 h-dvh overflow-y-auto bg-surface border-r border-divider">
      <div className="px-5 pt-6 pb-5 text-lg font-bold leading-tight">{businessName}</div>
      <nav aria-label="Main" className="flex flex-col gap-0.5 px-3">
        {NAV_ITEMS.filter(item => can(item.screen)).map(item => (
          <NavLink
            key={item.screen}
            to={item.path}
            className={({ isActive }) => cn("flex items-center gap-3 min-h-11 px-3 rounded-md font-medium transition-colors", isActive ? "bg-accent-100 text-accent-700" : "text-ink hover:bg-bg")}
          >
            <Icon name={item.screen} />
            <span className="flex-1">{item.label}</span>
            {item.screen === "pos" && cartCount > 0 && (
              <span aria-label={`${cartCount} in cart`} className="min-w-6 px-1.5 text-center text-xs leading-6 font-semibold rounded-full bg-accent text-white">{cartCount}</span>
            )}
          </NavLink>
        ))}
      </nav>
      <div className="mt-auto pt-4 px-3 flex flex-col"><StockBell wide /></div>
      <div className="px-5 pt-4 pb-1 flex items-center justify-between gap-2">
        <div className="min-w-0 text-sm">
          <div className="font-medium truncate">{staff.name}</div>
          <div className="text-muted">{capitalize(staff.role)}</div>
        </div>
        <Button variant="ghost" className="flex-none -mr-2" onClick={logout}>Sign out</Button>
      </div>
      <Link to="/change-password" className="mx-5 mb-4 min-h-9 flex items-center text-sm text-muted hover:text-ink hover:underline">Change password</Link>
    </aside>
  );
}
