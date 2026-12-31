import { cn } from "../../utils/cn";

interface Column { label: string; value: number }

export function ColumnChart({ columns, format, labelAll }: { columns: Column[]; format: (n: number) => string; labelAll?: boolean }) {
  const peak = Math.max(0, ...columns.map(c => c.value));
  const top = columns.findIndex(c => c.value === peak);
  return (
    <div className="flex gap-1 sm:gap-2 h-56">
      {columns.map((c, i) => (
        <div key={c.label} title={`${c.label}: ${format(c.value)}`} className="group flex-1 min-w-0 flex flex-col items-center">
          <div className="flex-1 w-full flex flex-col justify-end items-center border-b border-divider">
            <span className={cn("text-xs whitespace-nowrap mb-1", !(peak > 0 && (labelAll || i === top)) && "opacity-0 group-hover:opacity-100")}>{format(c.value)}</span>
            {/* 24px is kept free for the value above the tallest column */}
            <div className={cn("w-full max-w-16 rounded-t-sm origin-bottom animate-growY transition-[height] duration-500", i === top && peak > 0 ? "bg-accent" : "bg-accent-300")} style={{ animationDelay: `${i * 40}ms`, height: peak ? `calc((100% - 24px) * ${c.value / peak})` : 0 }} />
          </div>
          <span className="mt-1.5 text-xs text-muted truncate max-w-full">{c.label}</span>
        </div>
      ))}
    </div>
  );
}
