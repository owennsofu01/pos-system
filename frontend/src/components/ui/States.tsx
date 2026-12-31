import { ReactNode } from "react";
import { Button } from "./Button";

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="px-5 py-10 text-center">
      <p className="font-semibold">{title}</p>
      {children && <div className="mt-1 text-sm text-muted">{children}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="px-5 py-10 text-center">
      <p className="font-semibold">This didn’t load</p>
      <p className="mt-1 mb-4 text-sm text-muted">{message}</p>
      <Button onClick={onRetry}>Try again</Button>
    </div>
  );
}

export function LoadingRows({ rows = 6 }: { rows?: number }) {
  return (
    <div role="status" aria-label="Loading" className="p-5 flex flex-col gap-4">
      {Array.from({ length: rows }, (_, i) => <div key={i} className="skeleton h-6" />)}
    </div>
  );
}
