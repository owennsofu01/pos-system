import { useEffect, useRef, useState } from "react";

const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Runs a number up (or down) to its new value.
export function useCountUp(target: number, ms = 800): number {
  const [shown, setShown] = useState(() => (still() ? target : 0));
  const from = useRef(shown);
  from.current = shown;

  useEffect(() => {
    if (still()) { setShown(target); return; }
    const start = from.current, began = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const t = Math.min(1, Math.max(0, (now - began) / ms));
      setShown(t === 1 ? target : start + (target - start) * (1 - (1 - t) ** 3));
      if (t < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [target, ms]);

  return shown;
}
