import { FormEvent, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useAuthStore } from "../store/authStore";
import { toast } from "../store/toastStore";
import { errorText } from "../utils/errorText";
import { Button } from "../components/ui/Button";
import { Field, Input } from "../components/ui/Input";

export function ChangePasswordPage() {
  const { staff, changePassword, logout } = useAuthStore();
  const navigate = useNavigate();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (!staff) return <Navigate to="/login" replace />;
  const required = staff.mustChangePassword;
  const type = show ? "text" : "password";

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (next !== again) { setError("The new passwords don’t match."); return; }
    setError("");
    setBusy(true);
    try {
      await changePassword(current, next);
      toast.success("Password changed.");
      navigate("/", { replace: true });
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  }

  return (
    <main className="min-h-dvh flex flex-col items-center px-4 pt-[8vh] pb-8">
      <div className="w-full max-w-sm panel p-5 sm:p-6">
        <form onSubmit={submit} className="flex flex-col gap-4">
          <h1 className="text-lg">{required ? "Choose your own password" : "Change password"}</h1>
          <p className="-mt-2 text-sm text-muted">{required ? "You signed in with a temporary or shared password. Choose one only you know." : "You’ll be signed out on any other device."}</p>
          <input type="email" autoComplete="username" readOnly hidden value={staff.email} />
          <Field label="Current password"><Input type={type} autoComplete="current-password" autoFocus required value={current} onChange={e => setCurrent(e.target.value)} /></Field>
          <Field label="New password" hint="At least 8 characters"><Input type={type} autoComplete="new-password" required minLength={8} maxLength={72} value={next} onChange={e => setNext(e.target.value)} /></Field>
          <Field label="New password again"><Input type={type} autoComplete="new-password" required value={again} onChange={e => setAgain(e.target.value)} /></Field>
          <label className="inline-flex items-center gap-2 -mt-1 min-h-8 text-sm"><input type="checkbox" checked={show} onChange={e => setShow(e.target.checked)} />Show passwords</label>
          {error && <p role="alert" className="px-3 py-2 rounded-md text-sm bg-danger-100 text-danger">{error}</p>}
          <Button type="submit" variant="primary" className="!min-h-12 text-base" loading={busy}>Save password</Button>
          <Button variant="ghost" onClick={() => (required ? logout() : navigate(-1))}>{required ? "Sign out" : "Cancel"}</Button>
        </form>
      </div>
    </main>
  );
}
