import { useState } from "react";
import { Analytics } from "../../types/domain";
import { plural } from "../../utils/labels";
import { cn } from "../../utils/cn";
import { Tooltip } from "./Tooltip";

export const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
export const clock = (hour: number) => `${String(hour).padStart(2, "0")}:00`;

// Opening hours aren't stored, so show 08:00 to 18:00 plus any hour with sales.
export function hoursShown(hours: Analytics["hours"]) {
  const first = Math.min(8, ...hours.map(h => h.hour)), last = Math.max(18, ...hours.map(h => h.hour));
  return Array.from({ length: last - first + 1 }, (_, i) => first + i);
}

const STEPS = ["bg-bg", "bg-accent-200", "bg-accent-300", "bg-accent-400", "bg-accent", "bg-accent-800"];

export function BusyHours({ hours, large }: { hours: Analytics["hours"]; large?: boolean }) {
  const [on, setOn] = useState<{ day: number; hour: number } | null>(null);
  const columns = hoursShown(hours);
  const peak = Math.max(1, ...hours.map(h => h.sales));
  const count = (day: number, hour: number) => hours.find(h => h.day === day && h.hour === hour)?.sales ?? 0;
  const shade = (n: number) => STEPS[n === 0 ? 0 : Math.ceil((n / peak) * (STEPS.length - 1))];
  const grid = { gridTemplateColumns: `2.25rem repeat(${columns.length}, minmax(0, 1fr))` };

  return (
    <div>
      <div className="relative flex flex-col gap-0.5" onPointerLeave={() => setOn(null)}>
        {DAYS.map((name, day) => (
          <div key={name} className="grid gap-0.5 items-center" style={grid}>
            <span className="text-xs text-muted">{name.slice(0, 3)}</span>
            {columns.map((hour, i) => {
              const n = count(day, hour), active = on?.day === day && on.hour === hour;
              return (
                <span key={hour} onPointerEnter={() => setOn({ day, hour })} onPointerDown={() => setOn({ day, hour })}
                  className={cn("rounded-sm animate-fade", large ? "h-[clamp(28px,7vh,60px)]" : "h-7", shade(n), active && "outline outline-2 outline-ink")}
                  style={{ animationDelay: `${(day + i) * 35}ms` }} />
              );
            })}
          </div>
        ))}
        <div className="grid gap-0.5" style={grid}>
          <span />
          {columns.map((h, i) => <span key={h} className="text-xs text-muted whitespace-nowrap">{i % 3 === 0 ? clock(h) : ""}</span>)}
        </div>
        {on && (
          <Tooltip x={((columns.indexOf(on.hour) + 1) / (columns.length + 1)) * 100} top={`${(on.day / 8) * 100}%`}>
            <strong>{plural(count(on.day, on.hour), "sale")}</strong>
            <div className="text-white/75">{DAYS[on.day]}, {clock(on.hour)} to {clock((on.hour + 1) % 24)}</div>
          </Tooltip>
        )}
      </div>
      <div className="flex items-center gap-2 mt-3 text-xs text-muted" aria-hidden="true">
        None<span className="flex gap-0.5">{STEPS.map(s => <span key={s} className={cn("w-5 h-2.5 rounded-sm", s)} />)}</span>{plural(peak, "sale")}
      </div>
    </div>
  );
}
