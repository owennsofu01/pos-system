import { FormEvent, useState } from "react";
import { Navigate } from "react-router-dom";
import { useAuthStore } from "../store/authStore";
import { useSettings } from "../hooks/useSettings";
import { errorText } from "../utils/errorText";
import { Button } from "../components/ui/Button";
import { Field, Input } from "../components/ui/Input";

export function LoginPage() {
  const staff = useAuthStore(s => s.staff);
  const login = useAuthStore(s => s.login);
  const { settings } = useSettings();

  const [forgot, setForgot] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (staff) return <Navigate to="/" replace />;

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await login(email, password);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-dvh flex flex-col items-center px-4 pt-[12vh] pb-8">
      <div className="w-full max-w-sm">
        <p className="text-2xl font-bold mb-5">{settings.businessName}</p>
        <div className="panel p-5 sm:p-6">
          <form onSubmit={submit} className="flex flex-col gap-4">
            <h1 className="text-lg">Sign in</h1>
            <Field label="Email"><Input type="email" autoComplete="username" autoFocus required value={email} onChange={e => setEmail(e.target.value)} /></Field>
            <div>
                <Field label="Password"><Input type={showPassword ? "text" : "password"} autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} /></Field>
                <label className="inline-flex items-center gap-2 mt-2 min-h-8 text-sm"><input type="checkbox" checked={showPassword} onChange={e => setShowPassword(e.target.checked)} />Show password</label>
            </div>
            {error && <p role="alert" className="px-3 py-2 rounded-md text-sm bg-danger-100 text-danger">{error}</p>}
            <Button type="submit" variant="primary" className="!min-h-12 text-base" loading={busy}>Sign in</Button>
          </form>
        </div>
        <Button variant="ghost" className="mt-3 -ml-2.5" aria-expanded={forgot} onClick={() => setForgot(v => !v)}>Forgot your password?</Button>
        {forgot && <p className="text-sm text-muted">Ask a manager or admin to reset it in Settings, under Staff. They’ll give you a temporary password.</p>}
      </div>
    </main>
  );
}
