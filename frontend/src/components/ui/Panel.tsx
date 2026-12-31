import { HTMLAttributes, ReactNode } from "react";
import { cn } from "../../utils/cn";

interface PanelProps extends HTMLAttributes<HTMLElement> { heading?: string; action?: ReactNode }

export function Panel({ heading, action, children, className, ...rest }: PanelProps) {
  return (
    <section className={cn("panel min-w-0", className)} {...rest}>
      {heading && (
        <div className="flex items-center justify-between gap-3 px-4 sm:px-5 pt-4 pb-3">
          <h2 className="text-base">{heading}</h2>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}
