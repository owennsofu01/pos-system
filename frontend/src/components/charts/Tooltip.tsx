import { ReactNode } from "react";

// `x` is a percentage across the chart; past the middle it opens leftwards so
// it never leaves the panel.
export function Tooltip({ x, top, children }: { x: number; top: number | string; children: ReactNode }) {
  return (
    <div role="status" className="absolute z-10 pointer-events-none px-3 py-2 rounded-md bg-ink text-white text-sm shadow-overlay w-max max-w-[220px]"
      style={{ left: `${x}%`, top, transform: `translateX(${x > 50 ? "calc(-100% - 10px)" : "10px"})` }}>
      {children}
    </div>
  );
}
