import { FormEvent, useState } from "react";
import { Navigate } from "react-router-dom";
import { useAuthStore } from "../store/authStore";
import { useSettings } from "../hooks/useSettings";
import { authService } from "../services/auth.service";
import { errorText } from "../utils/errorText";
import { Button } from "../components/ui/Button";
import { Field, Input } from "../components/ui/Input";

export function LoginPage() {
  const staff = useAuthStore(s => s.staff);
  const login = useAuthStore(s => s.login);
  const { settings } = useSettings();

  const [resetting, setResetting] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  if (staff) return <Navigate to="/" replace />;

  async function submit(e: FormEvent) {
    e.preventDefault();
    setNote(null);
    setBusy(true);
    try {
      if (resetting) setNote({ ok: true, text: (await authService.requestReset(email)).message });
      else await login(email, password);
    } catch (err) {
      setNote({ ok: false, text: errorText(err) });
    } finally {
      setBusy(false);
    }
  }

  function switchMode() {
    setResetting(v => !v);
    setNote(null);
  }

  return (
    <main className="min-h-dvh flex flex-col items-center px-4 pt-[12vh] pb-8">
      <div className="w-full max-w-sm">
        <p className="text-2xl font-bold mb-5">{settings.businessName}</p>
        <div className="panel p-5 sm:p-6">
          <form onSubmit={submit} className="flex flex-col gap-4">
            <h1 className="text-lg">{resetting ? "Reset your password" : "Sign in"}</h1>
            {resetting && <p className="-mt-2 text-sm text-muted">We’ll email you a link to set a new one.</p>}
            <Field label="Email"><Input type="email" autoComplete="username" autoFocus required value={email} onChange={e => setEmail(e.target.value)} /></Field>
            {!resetting && (
              <div>
                <Field label="Password"><Input type={showPassword ? "text" : "password"} autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} /></Field>
                <label className="inline-flex items-center gap-2 mt-2 min-h-8 text-sm"><input type="checkbox" checked={showPassword} onChange={e => setShowPassword(e.target.checked)} />Show password</label>
              </div>
            )}
            {note && <p role={note.ok ? "status" : "alert"} className={`px-3 py-2 rounded-md text-sm ${note.ok ? "bg-good-100 text-good" : "bg-danger-100 text-danger"}`}>{note.text}</p>}
            <Button type="submit" variant="primary" className="!min-h-12 text-base" loading={busy}>{resetting ? "Email me a link" : "Sign in"}</Button>
          </form>
        </div>
        <Button variant="ghost" className="mt-3 -ml-2.5" onClick={switchMode}>{resetting ? "Back to sign in" : "Forgot your password?"}</Button>
      </div>
    </main>
  );
}
