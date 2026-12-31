import { ReactNode, useEffect, useId, useRef } from "react";
import { Icon } from "./Icon";

const FOCUSABLE = "button:not(:disabled), input:not(:disabled), textarea, a[href]";

// Bottom sheet on phones, centred on larger screens. Escape and the backdrop
// close it; focus stays inside and returns to the opener afterwards.
export function Dialog({ title, onClose, children, width = 440 }: { title: string; onClose: () => void; children: ReactNode; width?: number }) {
  const box = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  const titleId = useId();

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const el = box.current!;
    (el.querySelector<HTMLElement>("[data-autofocus]") ?? el).focus();
    // On the document, because focus drops out of the dialog when the focused
    // button is disabled during a save.
    const onKey = (e: KeyboardEvent) => {
      if (Array.from(document.querySelectorAll("[role=dialog]")).pop() !== el) return;
      if (e.key === "Escape") { e.stopPropagation(); close.current(); return; }
      if (e.key !== "Tab") return;
      const items = Array.from(el.querySelectorAll<HTMLElement>(FOCUSABLE));
      const first = items[0], last = items[items.length - 1];
      const at = document.activeElement;
      if (!el.contains(at)) { e.preventDefault(); first?.focus(); }
      else if (e.shiftKey && (at === first || at === el)) { e.preventDefault(); last?.focus(); }
      else if (!e.shiftKey && at === last) { e.preventDefault(); first?.focus(); }
    };
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      opener?.focus();
    };
  }, []);

  return (
    <div className="fixed inset-0 z-50 bg-ink/50 flex items-end sm:items-center justify-center sm:p-4" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <div
        ref={box} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1}
        style={{ maxWidth: width }}
        className="w-full max-h-[92dvh] overflow-y-auto bg-surface rounded-t-xl sm:rounded-lg shadow-overlay animate-rise outline-none max-sm:!max-w-none pb-[env(safe-area-inset-bottom)]"
      >
        <div className="flex items-center justify-between gap-3 pl-5 pr-2 pt-3">
          <h2 id={titleId} className="text-lg">{title}</h2>
          <button type="button" aria-label="Close" onClick={onClose} className="w-11 h-11 grid place-items-center rounded-md text-muted hover:bg-bg"><Icon name="close" /></button>
        </div>
        <div className="px-5 pb-5 pt-2">{children}</div>
      </div>
    </div>
  );
}
