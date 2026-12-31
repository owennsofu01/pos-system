import { ReactNode, useState } from "react";
import { Dialog } from "./Dialog";
import { Button } from "./Button";
import { errorText } from "../../utils/errorText";
import { Notice } from "./Notice";

export interface Confirmation { title: string; body: ReactNode; confirmLabel: string; run: () => Promise<void> }

// Stays open while the request runs, and on failure so it can be retried.
export function ConfirmDialog({ title, body, confirmLabel, run, onClose }: Confirmation & { onClose: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function confirm() {
    setBusy(true);
    setError("");
    try { await run(); onClose(); }
    catch (err) { setError(errorText(err)); setBusy(false); }
  }

  return (
    <Dialog title={title} onClose={() => !busy && onClose()} width={420}>
      <div className="text-sm text-muted">{body}</div>
      {error && <Notice className="mt-3">{error}</Notice>}
      <div className="flex justify-end gap-2 mt-5">
        <Button data-autofocus onClick={onClose} disabled={busy}>Cancel</Button>
        <Button variant="danger" onClick={confirm} loading={busy}>{confirmLabel}</Button>
      </div>
    </Dialog>
  );
}
