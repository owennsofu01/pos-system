import { ReactNode } from "react";
import { cn } from "../../utils/cn";

const TONES = { danger: "bg-danger-100 text-danger", warn: "bg-warn-100 text-warn", good: "bg-good-100 text-good" };

// A message about what's on screen: why something failed, or needs attention.
export function Notice({ tone = "danger", className, children }: { tone?: keyof typeof TONES; className?: string; children: ReactNode }) {
  return <div role={tone === "danger" ? "alert" : "status"} className={cn("px-3.5 py-2.5 rounded-md text-sm break-words", TONES[tone], className)}>{children}</div>;
}
