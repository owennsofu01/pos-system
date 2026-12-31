import { useToastStore } from "../../store/toastStore";
import { Icon } from "./Icon";
import { cn } from "../../utils/cn";

export function Toaster() {
  const { toasts, dismiss } = useToastStore();
  return (
    <div aria-live="polite" className="fixed z-[60] top-3 inset-x-3 flex flex-col items-center gap-2 pointer-events-none">
      {toasts.map(t => (
        <div key={t.id} role={t.tone === "error" ? "alert" : undefined}
          className={cn("pointer-events-auto w-full sm:w-auto sm:min-w-[300px] max-w-md flex items-center gap-3 pl-4 pr-1 rounded-lg shadow-overlay text-white animate-rise", { success: "bg-ink", warning: "bg-warn", error: "bg-danger-700" }[t.tone])}>
          <Icon name={t.tone === "success" ? "check" : "alert"} size={18} />
          <span className="flex-1 py-3 text-sm">{t.message}</span>
          {t.action && (
            <button type="button" className="min-h-11 px-3 text-sm font-semibold underline underline-offset-2 rounded-md focus-visible:outline-white" onClick={() => { t.action!.run(); dismiss(t.id); }}>
              {t.action.label}
            </button>
          )}
          <button type="button" aria-label="Dismiss" className="w-11 h-11 grid place-items-center rounded-md focus-visible:outline-white" onClick={() => dismiss(t.id)}><Icon name="close" size={16} /></button>
        </div>
      ))}
    </div>
  );
}
