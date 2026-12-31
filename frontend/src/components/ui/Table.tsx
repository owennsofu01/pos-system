import { ReactNode } from "react";
import { cn } from "../../utils/cn";

// `stack` turns rows into cards on phones; give each td a data-label.
export function Table({ children, stack }: { children: ReactNode; stack?: boolean }) {
  return (
    <div className="overflow-x-auto">
      <table className={cn("table", stack && "table-stack")}>{children}</table>
    </div>
  );
}
