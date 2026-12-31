import { ReactNode, useEffect, useRef, useState } from "react";
import { Button } from "../ui/Button";
import { Icon } from "../ui/Icon";

export interface Slide { title: string; content: ReactNode }

const SECONDS = 8;

// Full screen, one chart at a time. Each chart animates as its slide opens.
export function Presentation({ heading, slides, onClose }: { heading: string; slides: Slide[]; onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const [playing, setPlaying] = useState(false);
  const close = useRef(onClose);
  close.current = onClose;
  const last = slides.length - 1;
  const go = (n: number) => { setPlaying(false); setAt(cur => Math.min(last, Math.max(0, cur + n))); };

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const el = box.current!;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    el.focus();
    // Not every browser allows full screen (iPhones don't); it still covers the page.
    let entered = false;
    el.requestFullscreen?.().then(() => { entered = true; }, () => {});
    const onChange = () => { if (entered && !document.fullscreenElement) close.current(); };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close.current();
      else if (e.key === "ArrowRight" || e.key === "PageDown") go(1);
      else if (e.key === "ArrowLeft" || e.key === "PageUp") go(-1);
      else if (e.key === "Tab") {
        const items = Array.from(el.querySelectorAll<HTMLElement>("button:not(:disabled), [tabindex='0']"));
        const first = items[0], end = items[items.length - 1], now = document.activeElement;
        if (e.shiftKey && (now === first || now === el)) { e.preventDefault(); end.focus(); }
        else if (!e.shiftKey && now === end) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener("fullscreenchange", onChange);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("fullscreenchange", onChange);
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
      opener?.focus();
    };
  }, []);

  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => setAt(cur => (cur === last ? 0 : cur + 1)), SECONDS * 1000);
    return () => clearTimeout(timer);
  }, [playing, at]);

  return (
    <div ref={box} role="dialog" aria-modal="true" aria-label="Presentation" tabIndex={-1} className="fixed inset-0 z-50 bg-surface outline-none flex flex-col">
      <div className="flex-none flex items-center justify-between gap-3 pl-5 sm:pl-10 pr-3 sm:pr-8 pt-3 sm:pt-6">
        <p className="text-muted min-w-0 truncate">{heading}</p>
        <button type="button" aria-label="Close presentation" onClick={onClose} className="flex-none w-11 h-11 grid place-items-center rounded-md text-muted hover:bg-bg"><Icon name="close" /></button>
      </div>
      <div key={at} aria-live={playing ? "off" : "polite"} className="flex-1 min-h-0 overflow-y-auto px-5 sm:px-10 lg:px-20 py-4 flex flex-col">
        <h2 className="text-2xl sm:text-4xl lg:text-5xl leading-tight max-w-[22ch] animate-rise">{slides[at].title}</h2>
        <div className="my-auto py-6 w-full max-w-[1200px] mx-auto">{slides[at].content}</div>
      </div>
      <div className="flex-none flex items-center gap-2 px-5 sm:px-10 pt-2 pb-[calc(1rem+env(safe-area-inset-bottom))]">
        <Button onClick={() => setPlaying(v => !v)}>{playing ? "Pause" : "Play"}</Button>
        <span className="mx-auto text-sm text-muted">{at + 1} of {slides.length}</span>
        <Button aria-label="Previous slide" disabled={at === 0} onClick={() => go(-1)}><Icon name="back" /></Button>
        <Button variant="primary" aria-label="Next slide" disabled={at === last} onClick={() => go(1)}><Icon name="forward" /></Button>
      </div>
    </div>
  );
}
