import { KeyboardEvent, PointerEvent, useEffect, useRef, useState } from "react";
import { TrendPoint } from "../../types/domain";
import { Tooltip } from "./Tooltip";

const PAD = { top: 12, right: 14, bottom: 26, left: 52 };

// Round axis steps: 1, 2, 2.5 or 5 times a power of ten.
function axisStep(max: number) {
  const rough = max / 4, power = 10 ** Math.floor(Math.log10(rough));
  return ([1, 2, 2.5, 5].find(s => s * power >= rough) ?? 10) * power;
}

const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });
const plain = new Intl.NumberFormat("en-US");
const shortLabel = (label: string) => label.split(" to ")[0].replace(/ \d{4}$/, "");

export function TrendChart({ points, format, height = 260 }: { points: TrendPoint[]; format: (n: number) => string; height?: number }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [at, setAt] = useState<number | null>(null);

  useEffect(() => {
    const watch = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    watch.observe(box.current!);
    return () => watch.disconnect();
  }, []);

  const highest = Math.max(...points.flatMap(p => [p.value, p.previousValue]), 0);
  const step = axisStep(highest || 4);
  const max = Math.max(step, Math.ceil(highest / step) * step);
  const ticks = Array.from({ length: Math.round(max / step) + 1 }, (_, i) => i * step);
  const inner = { w: Math.max(0, width - PAD.left - PAD.right), h: height - PAD.top - PAD.bottom };
  const x = (i: number) => PAD.left + (points.length > 1 ? (i / (points.length - 1)) * inner.w : inner.w / 2);
  const y = (v: number) => PAD.top + inner.h * (1 - v / max);
  const line = (pick: (p: TrendPoint) => number) => points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(pick(p)).toFixed(1)}`).join("");
  const last = points.length - 1;
  // Count back from the end so the latest point always has its label.
  const every = Math.max(1, Math.ceil(points.length / Math.max(2, Math.floor(inner.w / 64))));

  function onMove(e: PointerEvent) {
    const left = box.current!.getBoundingClientRect().left;
    setAt(Math.min(last, Math.max(0, Math.round(((e.clientX - left - PAD.left) / (inner.w || 1)) * last))));
  }
  function onKey(e: KeyboardEvent) {
    const move = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!move) return;
    e.preventDefault();
    e.stopPropagation();
    setAt(cur => Math.min(last, Math.max(0, (cur ?? last) + move)));
  }
  const point = at === null ? null : points[at];

  return (
    <div>
      <div className="flex flex-wrap gap-x-5 gap-y-1 mb-2 text-sm text-muted">
        <span className="flex items-center gap-2"><span className="w-5 h-0.5 bg-accent" />This period</span>
        <span className="flex items-center gap-2"><span className="w-5 h-0.5 bg-divider-strong" />Period before</span>
      </div>
      <div ref={box} tabIndex={0} role="group" aria-label="Sales over time. Use the left and right arrow keys to read each point."
        className="relative touch-pan-y rounded-md" style={{ height }}
        onPointerMove={onMove} onPointerDown={onMove} onPointerLeave={() => setAt(null)} onKeyDown={onKey} onFocus={() => setAt(cur => cur ?? last)} onBlur={() => setAt(null)}>
        {width > 0 && (
          <svg width={width} height={height} aria-hidden="true" className="block text-xs">
            {ticks.map(t => (
              <g key={t}>
                <line x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} className="stroke-divider" strokeWidth={1} />
                <text x={PAD.left - 8} y={y(t)} dy="0.32em" textAnchor="end" className="fill-muted tabular-nums">{max >= 10000 ? compact.format(t) : plain.format(t)}</text>
              </g>
            ))}
            {points.map((p, i) => (last - i) % every === 0 && (
              <text key={i} x={x(i)} y={height - 6} textAnchor={i === last ? "end" : i === 0 ? "start" : "middle"} className="fill-muted">{shortLabel(p.label)}</text>
            ))}
            <path d={line(p => p.previousValue)} fill="none" strokeWidth={2} strokeLinejoin="round" className="stroke-divider-strong animate-fade" />
            <path d={`${line(p => p.value)}L${x(last)} ${y(0)}L${x(0)} ${y(0)}Z`} className="fill-accent/10 animate-fade" style={{ animationDelay: "700ms" }} />
            <path d={line(p => p.value)} pathLength={1} strokeDasharray={1} fill="none" strokeWidth={2} strokeLinejoin="round" className="stroke-accent animate-draw" />
            {at !== null && <line x1={x(at)} x2={x(at)} y1={PAD.top} y2={y(0)} className="stroke-muted" strokeWidth={1} />}
            {point && <circle cx={x(at!)} cy={y(point.previousValue)} r={4} className="fill-divider-strong stroke-surface" strokeWidth={2} />}
            <circle cx={x(at ?? last)} cy={y(points[at ?? last].value)} r={5} className="fill-accent stroke-surface animate-fade" style={{ animationDelay: "1000ms" }} strokeWidth={2} />
          </svg>
        )}
        {point && (
          <Tooltip x={(x(at!) / width) * 100} top={8}>
            <div className="flex items-center gap-2"><span className="w-3 h-0.5 bg-accent-300" /><strong>{format(point.value)}</strong></div>
            <div className="text-white/75 mb-1">{point.label}</div>
            <div className="flex items-center gap-2"><span className="w-3 h-0.5 bg-divider-strong" /><strong>{format(point.previousValue)}</strong></div>
            <div className="text-white/75">{point.previousLabel}</div>
          </Tooltip>
        )}
      </div>
    </div>
  );
}
