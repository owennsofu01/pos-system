import { useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { Button } from "../ui/Button";
import { Dialog } from "../ui/Dialog";
import { Icon } from "../ui/Icon";
import { cn } from "../../utils/cn";
import { capitalize } from "../../utils/labels";
import { NAV_ITEMS } from "./nav";

const TAB = "relative flex-1 min-w-0 flex flex-col items-center justify-center gap-0.5 text-xs font-medium";

export function MobileNav({ cartCount }: { cartCount: number }) {
  const { staff, can, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  if (!staff) return null;

  const items = NAV_ITEMS.filter(i => can(i.screen));
  const tabs = items.slice(0, 4);
  const rest = items.slice(4);

  return (
    <>
      <nav aria-label="Main" className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-surface border-t border-divider pb-[env(safe-area-inset-bottom)]">
        <div className="flex h-16">
          {tabs.map(i => (
            <NavLink key={i.screen} to={i.path} className={({ isActive }) => cn(TAB, isActive ? "text-accent" : "text-muted")}>
              <Icon name={i.screen} size={22} />
              {i.short}
              {i.screen === "pos" && cartCount > 0 && (
                <span aria-label={`${cartCount} in cart`} className="absolute top-1.5 left-1/2 ml-2 min-w-5 px-1 text-center text-[11px] leading-5 font-semibold rounded-full bg-accent text-white">{cartCount}</span>
              )}
            </NavLink>
          ))}
          <button type="button" aria-haspopup="dialog" onClick={() => setOpen(true)} className={cn(TAB, rest.some(i => i.path === pathname) ? "text-accent" : "text-muted")}>
            <Icon name="more" size={22} />More
          </button>
        </div>
      </nav>
      {open && (
        <Dialog title="More" onClose={() => setOpen(false)}>
          <div className="flex flex-col">
            {rest.map(i => (
              <NavLink key={i.screen} to={i.path} onClick={() => setOpen(false)}
                className={({ isActive }) => cn("flex items-center gap-3 min-h-12 px-2 -mx-2 rounded-md font-medium", isActive ? "bg-accent-100 text-accent-700" : "hover:bg-bg")}>
                <Icon name={i.screen} />{i.label}
              </NavLink>
            ))}
          </div>
          <div className="flex items-center justify-between gap-3 mt-3 pt-4 border-t border-divider text-sm">
            <span><span className="font-medium">{staff.name}</span><span className="block text-muted">{capitalize(staff.role)}</span></span>
            <Button onClick={logout}>Sign out</Button>
          </div>
          <Link to="/change-password" className="btn btn-ghost mt-2 -ml-2.5">Change password</Link>
        </Dialog>
      )}
    </>
  );
}
