import { InputHTMLAttributes, ReactNode, TextareaHTMLAttributes, forwardRef } from "react";
import { cn } from "../../utils/cn";
import { Icon } from "./Icon";

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>((props, ref) => (
  <input ref={ref} {...props} className={cn("input", props.className)} />
));

export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={cn("input", props.className)} />;
}

export const SearchInput = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(({ className, ...props }, ref) => (
  <div className={cn("relative", className)}>
    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted pointer-events-none"><Icon name="search" size={18} /></span>
    <input ref={ref} type="search" aria-label={props.placeholder} {...props} className="input !pl-10" />
  </div>
));

export function Field({ label, error, hint, children, className }: { label: string; error?: string; hint?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <label className={cn("block min-w-0", className)}>
      <span className="block text-sm font-medium mb-1">{label}</span>
      {children}
      {error ? <span role="alert" className="block mt-1 text-[13px] text-danger">{error}</span>
        : hint && <span className="block mt-1 text-[13px] text-muted">{hint}</span>}
    </label>
  );
}
