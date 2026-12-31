import { FormEvent, useState } from "react";
import { Role } from "../../types/domain";
import { NewLogin, staffService } from "../../services/staff.service";
import { useAuthStore } from "../../store/authStore";
import { errorText } from "../../utils/errorText";
import { capitalize } from "../../utils/labels";
import { Dialog } from "../ui/Dialog";
import { Field, Input } from "../ui/Input";
import { Button } from "../ui/Button";
import { ChoiceChips } from "../ui/ChoiceChips";
import { Notice } from "../ui/Notice";

const ALL_ROLES: Role[] = ["admin", "manager", "cashier", "viewer"];

export function StaffFormDialog({ onClose, onSaved }: { onClose: () => void; onSaved: (login: NewLogin) => void }) {
  const me = useAuthStore(st => st.staff);
  const roles = ALL_ROLES.filter(r => r !== "admin" || me?.role === "admin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("cashier");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function save(e: FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      onSaved(await staffService.create({ name: name.trim(), email, role }));
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  }

  return (
    <Dialog title="Add staff" onClose={onClose}>
      <form onSubmit={save} className="flex flex-col gap-4">
        <Field label="Name"><Input data-autofocus required pattern=".*\S.*" value={name} onChange={e => setName(e.target.value)} /></Field>
        <Field label="Email"><Input type="email" required value={email} onChange={e => setEmail(e.target.value)} /></Field>
        <div>
          <div className="text-sm font-medium mb-1">Role</div>
          <ChoiceChips label="Role" options={roles} value={role} onChange={setRole} labelFor={capitalize} />
        </div>
        {error && <Notice>{error}</Notice>}
        <div className="flex justify-end gap-2">
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" loading={busy}>Add staff</Button>
        </div>
      </form>
    </Dialog>
  );
}
