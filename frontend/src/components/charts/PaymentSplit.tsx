import { useState } from "react";
import { Analytics, PaymentMethod } from "../../types/domain";
import { METHOD_LABELS } from "../../utils/labels";
import { cn } from "../../utils/cn";

const COLORS: Record<PaymentMethod, string> = { cash: "bg-method-cash", card: "bg-method-card", mobile_money: "bg-method-mobile" };

export function PaymentSplit({ payments, format, large }: { payments: Analytics["payments"]; format: (n: number) => string; large?: boolean }) {
  const [on, setOn] = useState<PaymentMethod | null>(null);
  const total = payments.reduce((a, p) => a + p.amount, 0) || 1;
  const percent = (n: number) => `${Math.round((n / total) * 100)}%`;
  const dim = (m: PaymentMethod) => on !== null && on !== m && "opacity-40";

  return (
    <div onPointerLeave={() => setOn(null)}>
      <div aria-hidden="true" className={cn("flex gap-0.5 origin-left animate-growX", large ? "h-7 mb-8" : "h-3 mb-4")}>
        {payments.filter(p => p.amount > 0).map(p => (
          <div key={p.method} onPointerEnter={() => setOn(p.method)} className={cn("rounded-sm min-w-1 transition-opacity", COLORS[p.method], dim(p.method))} style={{ flexGrow: p.amount, flexBasis: 0 }} />
        ))}
      </div>
      <ul className={cn("flex flex-col", large && "gap-3 text-lg sm:text-2xl")}>
        {payments.map(p => (
          <li key={p.method} onPointerEnter={() => setOn(p.method)} className={cn("flex items-center gap-2.5 min-h-9 transition-opacity", dim(p.method))}>
            <span className={cn("w-3 h-3 rounded-sm flex-none", COLORS[p.method])} />
            <span className="font-medium mr-auto">{METHOD_LABELS[p.method]}</span>
            <span className="text-muted">{format(p.amount)}</span>
            <span className="min-w-[2.75em] text-right font-semibold">{percent(p.amount)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
