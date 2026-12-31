import { FormEvent, useState } from "react";
import { Customer } from "../../types/domain";
import { customersService } from "../../services/customers.service";
import { errorText } from "../../utils/errorText";
import { Button } from "../ui/Button";
import { Dialog } from "../ui/Dialog";
import { Field, Input } from "../ui/Input";
import { Notice } from "../ui/Notice";

// `typed` is what was searched for before finding they weren't on the list.
export function CustomerFormDialog({ typed = "", onClose, onSaved }: { typed?: string; onClose: () => void; onSaved: (c: Customer) => void }) {
  const isPhone = /^[+\d][\d\s()-]*$/.test(typed);
  const [name, setName] = useState(isPhone ? "" : typed);
  const [phone, setPhone] = useState(isPhone ? typed : "");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function save(e: FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try { onSaved(await customersService.create({ name: name.trim(), phone: phone.trim(), email: email.trim() })); }
    catch (err) { setError(errorText(err)); setBusy(false); }
  }

  return (
    <Dialog title="Add customer" onClose={onClose}>
      <form onSubmit={save} className="flex flex-col gap-4">
        <Field label="Name"><Input data-autofocus required maxLength={160} pattern=".*\S.*" autoComplete="off" value={name} onChange={e => setName(e.target.value)} /></Field>
        <Field label="Phone (optional)"><Input type="tel" maxLength={40} autoComplete="off" value={phone} onChange={e => setPhone(e.target.value)} /></Field>
        <Field label="Email (optional)" hint="Needed for emailed receipts"><Input type="email" maxLength={190} autoComplete="off" value={email} onChange={e => setEmail(e.target.value)} /></Field>
        {error && <Notice>{error}</Notice>}
        <div className="flex justify-end gap-2">
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" loading={busy}>Add customer</Button>
        </div>
      </form>
    </Dialog>
  );
}
