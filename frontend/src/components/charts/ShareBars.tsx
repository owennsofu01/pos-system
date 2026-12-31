import { cn } from "../../utils/cn";

// Labelled horizontal bars, used for categories, payment methods and, on
// phones, report periods. `large` is for presenting.
export function ShareBars({ rows, large }: { rows: Array<{ label: string; value: string; share: number }>; large?: boolean }) {
  return (
    <div className={cn("flex flex-col", large ? "gap-4 sm:gap-6" : "gap-3.5")}>
      {rows.map((r, i) => (
        <div key={r.label}>
          <div className={cn("flex justify-between gap-3 mb-1", large ? "text-lg sm:text-2xl" : "text-sm")}><span className="font-medium">{r.label}</span><span className="text-muted">{r.value}</span></div>
          <div className={cn("rounded-sm bg-bg overflow-hidden", large ? "h-3 sm:h-4" : "h-2")}><div className="h-full rounded-sm bg-accent origin-left animate-growX transition-[width] duration-500" style={{ animationDelay: `${i * 60}ms`, width: `${Math.min(100, r.share * 100)}%` }} /></div>
        </div>
      ))}
    </div>
  );
}
