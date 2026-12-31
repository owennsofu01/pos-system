import { ReactNode } from "react";
import { cn } from "../../utils/cn";

const TONES = {
  neutral: "bg-bg text-muted",
  accent: "bg-accent-100 text-accent-700",
  good: "bg-good-100 text-good",
  warn: "bg-warn-100 text-warn",
  danger: "bg-danger-100 text-danger"
};

export function Tag({ tone = "neutral", children }: { tone?: keyof typeof TONES; children: ReactNode }) {
  return <span className={cn("tag", TONES[tone])}>{children}</span>;
}
