import { ReactNode } from "react";
import { StockBell } from "../stock/StockAlerts";

export function Page({ title, actions, children }: { title: string; actions?: ReactNode; children: ReactNode }) {
  return (
    <div className="w-full max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-5 lg:py-7 flex flex-col gap-5">
      <header className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl mr-auto">{title}</h1>
        <StockBell className="lg:hidden" />
        {actions}
      </header>
      {children}
    </div>
  );
}
