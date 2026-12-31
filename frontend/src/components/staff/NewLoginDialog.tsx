import { useState } from "react";
import { NewLogin } from "../../services/staff.service";
import { Button } from "../ui/Button";
import { Dialog } from "../ui/Dialog";
import { Notice } from "../ui/Notice";

export function NewLoginDialog({ login, onClose }: { login: NewLogin; onClose: () => void }) {
  const [copied, setCopied] = useState<boolean | null>(null);
  const copy = () => navigator.clipboard.writeText(login.temporaryPassword).then(() => setCopied(true), () => setCopied(false));

  return (
    <Dialog title={`Temporary password for ${login.staff.name}`} onClose={onClose}>
      <p className="text-sm text-muted">Give this to them now, because it won’t be shown again. They’ll choose their own when they sign in as {login.staff.email}.</p>
      <p className="my-4 px-4 py-3 rounded-lg bg-bg text-xl font-semibold tracking-wide text-center select-all">{login.temporaryPassword}</p>
      {copied === false && <Notice className="mb-3">Couldn’t copy. Write it down instead.</Notice>}
      <div className="flex justify-end gap-2">
        <Button onClick={copy}>{copied ? "Copied" : "Copy"}</Button>
        <Button variant="primary" onClick={onClose}>Done</Button>
      </div>
    </Dialog>
  );
}
