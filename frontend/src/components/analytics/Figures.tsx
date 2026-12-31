import { Analytics } from "../../types/domain";
import { useCountUp } from "../../hooks/useCountUp";
import { cn } from "../../utils/cn";

export function changeSince(now: number, before: number): number | null {
  return before > 0 ? Math.round(((now - before) / before) * 100) : null;
}

export function Figures({ data, format, large }: { data: Analytics; format: (n: number) => string; large?: boolean }) {
  const { current: c, previous: p } = data;
  const whole = (n: number) => Math.round(n).toLocaleString("en-US");
  return (
    <dl className={cn("grid gap-x-5 gap-y-5", large ? "sm:grid-cols-2 sm:gap-y-12 sm:gap-x-16" : "grid-cols-2 lg:grid-cols-4")}>
      <Figure label="Sales" now={c.revenue} before={p.revenue} format={format} large={large} />
      <Figure label="Estimated profit" now={c.profit} before={p.profit} format={format} large={large} />
      <Figure label="Number of sales" now={c.sales} before={p.sales} format={whole} large={large} />
      <Figure label="Average sale" now={c.averageSale} before={p.averageSale} format={format} large={large} />
    </dl>
  );
}

function Figure({ label, now, before, format, large }: { label: string; now: number; before: number; format: (n: number) => string; large?: boolean }) {
  const shown = useCountUp(now);
  const change = changeSince(now, before);
  return (
    <div className="min-w-0">
      <dt className={cn("text-muted", large ? "text-lg" : "text-sm")}>{label}</dt>
      <dd>
        <span className={cn("block font-bold leading-tight", large ? "text-4xl lg:text-6xl" : "text-2xl sm:text-3xl")}>
          <span aria-hidden="true">{format(shown)}</span><span className="sr-only">{format(now)}</span>
        </span>
        <span className={cn("text-sm", change === null || change === 0 ? "text-muted" : change > 0 ? "text-good" : "text-danger")}>
          {change === null ? "Nothing earlier to compare" : change === 0 ? "Same as before" : `${change > 0 ? "▲ Up" : "▼ Down"} ${Math.abs(change)}%`}
        </span>
      </dd>
    </div>
  );
}
