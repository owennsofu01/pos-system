import { FormEvent, ReactNode, useEffect, useState } from "react";
import { CURRENCIES, EmailSecurity, EmailSettings, Settings, Staff } from "../types/domain";
import { settingsService } from "../services/settings.service";
import { NewLogin, staffService } from "../services/staff.service";
import { useLoad } from "../hooks/useLoad";
import { useSettingsStore } from "../hooks/useSettings";
import { refreshStock } from "../store/stockStore";
import { useAuth } from "../hooks/useAuth";
import { BackupsPanel } from "../components/settings/BackupsPanel";
import { useAuthStore } from "../store/authStore";
import { toast } from "../store/toastStore";
import { errorText } from "../utils/errorText";
import { capitalize } from "../utils/labels";
import { Page } from "../components/ui/Page";
import { Panel } from "../components/ui/Panel";
import { Field, Input, Textarea } from "../components/ui/Input";
import { Button } from "../components/ui/Button";
import { ChoiceChips } from "../components/ui/ChoiceChips";
import { Table } from "../components/ui/Table";
import { Tag } from "../components/ui/Tag";
import { ErrorState, LoadingRows } from "../components/ui/States";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { NewLoginDialog } from "../components/staff/NewLoginDialog";
import { StaffFormDialog } from "../components/staff/StaffFormDialog";

const SECURITY_OPTIONS: EmailSecurity[] = ["None", "TLS", "SSL"];

// A draft of saved data, plus whether it differs and how to save it.
function useDraft<T>(load: () => Promise<T>, save: (v: T) => Promise<T>, savedMessage: string) {
  const { data: saved, setData: setSaved, error, reload } = useLoad(load);
  const [draft, setDraft] = useState<T | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { setDraft(saved); }, [saved]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!draft) return;
    setBusy(true);
    try { setSaved(await save(draft)); toast.success(savedMessage); }
    catch (err) { toast.error(`Not saved. ${errorText(err)}`); }
    finally { setBusy(false); }
  }

  return {
    draft, error, reload, busy, submit,
    dirty: JSON.stringify(draft) !== JSON.stringify(saved),
    set: (patch: Partial<T>) => setDraft(d => d && { ...d, ...patch })
  };
}

export function SettingsPage() {
  const profile = useDraft<Settings>(settingsService.get, async v => {
    const settings = await settingsService.update(v);
    useSettingsStore.setState({ settings });
    refreshStock(); // the low-stock level may have changed
    return settings;
  }, "Business settings saved.");
  const mail = useDraft<EmailSettings>(settingsService.getEmail, settingsService.updateEmail, "Email settings saved.");
  const staff = useLoad(staffService.list);
  const [addingStaff, setAddingStaff] = useState(false);
  const [resetting, setResetting] = useState<Staff | null>(null);
  const [newLogin, setNewLogin] = useState<NewLogin | null>(null);
  const me = useAuthStore(st => st.staff);
  const { can } = useAuth();
  const [removing, setRemoving] = useState<Staff | null>(null);
  const [testing, setTesting] = useState(false);

  const s = profile.draft;
  const m = mail.draft;

  async function sendTest() {
    if (!m) return;
    setTesting(true);
    try {
      const result = await settingsService.sendTest(m.replyTo);
      (result.ok ? toast.success : toast.error)(result.message);
    } catch (err) { toast.error(errorText(err)); }
    finally { setTesting(false); }
  }

  return (
    <Page title="Settings">
      <div className="grid gap-5 xl:grid-cols-2 items-start">
        <Panel heading="Business">
          {!s ? (profile.error ? <ErrorState message={profile.error} onRetry={profile.reload} /> : <LoadingRows />) : (
            <form onSubmit={profile.submit}>
              <div className="grid sm:grid-cols-2 gap-4 px-4 sm:px-5 pb-5">
                <Field label="Business name"><Input required value={s.businessName} onChange={e => profile.set({ businessName: e.target.value })} /></Field>
                <Field label="Business type"><Input value={s.businessType} onChange={e => profile.set({ businessType: e.target.value })} /></Field>
                <Field label="Tax rate (%)"><Input type="number" inputMode="decimal" min={0} step="any" value={s.taxRate} onChange={e => profile.set({ taxRate: Number(e.target.value) })} /></Field>
                <Field label="Currency">
                  <select className="input" value={s.currency} onChange={e => profile.set({ currency: e.target.value })}>
                    {CURRENCIES.map(c => <option key={c.code} value={c.code}>{c.code} ({c.symbol})</option>)}
                  </select>
                </Field>
                <Field label="Low stock warning at" hint="Units left"><Input type="number" inputMode="numeric" min={0} value={s.lowStockThreshold} onChange={e => profile.set({ lowStockThreshold: Number(e.target.value) })} /></Field>
                <Field label="Loyalty points" hint="Earned per currency unit spent"><Input type="number" inputMode="decimal" min={0} step="any" value={s.pointsPerUnit} onChange={e => profile.set({ pointsPerUnit: Number(e.target.value) })} /></Field>
                <Field label="Receipt footer" className="sm:col-span-2"><Textarea value={s.receiptFooter} onChange={e => profile.set({ receiptFooter: e.target.value })} /></Field>
              </div>
              <SaveBar dirty={profile.dirty} busy={profile.busy} />
            </form>
          )}
        </Panel>

        <Panel heading="Email receipts">
          {!m ? (mail.error ? <ErrorState message={mail.error} onRetry={mail.reload} /> : <LoadingRows />) : (
            <form onSubmit={mail.submit}>
              <div className="grid sm:grid-cols-2 gap-4 px-4 sm:px-5 pb-5">
                <Field label="Sender name"><Input value={m.fromName} onChange={e => mail.set({ fromName: e.target.value })} /></Field>
                <Field label="From address"><Input type="email" value={m.fromAddress} onChange={e => mail.set({ fromAddress: e.target.value })} /></Field>
                <Field label="Reply-to"><Input type="email" value={m.replyTo} onChange={e => mail.set({ replyTo: e.target.value })} /></Field>
                <Field label="SMTP username"><Input value={m.username} onChange={e => mail.set({ username: e.target.value })} /></Field>
                <Field label="SMTP host"><Input value={m.host} onChange={e => mail.set({ host: e.target.value })} /></Field>
                <Field label="Port"><Input type="number" inputMode="numeric" min={1} value={m.port} onChange={e => mail.set({ port: Number(e.target.value) })} /></Field>
                <div className="sm:col-span-2">
                  <div className="text-sm font-medium mb-1">Encryption</div>
                  <ChoiceChips label="Encryption" options={SECURITY_OPTIONS} value={m.security} onChange={security => mail.set({ security })} />
                </div>
                <Field label="Receipt subject" className="sm:col-span-2" hint={`Preview: ${m.subjectTemplate.replace("{business}", s?.businessName ?? "").replace("{receipt}", "R-24812")}`}>
                  <Input value={m.subjectTemplate} onChange={e => mail.set({ subjectTemplate: e.target.value })} />
                </Field>
                <label className="sm:col-span-2 flex items-center gap-2.5 min-h-10 text-sm cursor-pointer">
                  <input type="checkbox" checked={m.autoSend} onChange={e => mail.set({ autoSend: e.target.checked })} />
                  Email the receipt automatically when a customer is on the sale
                </label>
              </div>
              <SaveBar dirty={mail.dirty} busy={mail.busy}><Button onClick={sendTest} loading={testing}>Send test email</Button></SaveBar>
            </form>
          )}
        </Panel>

        <Panel heading="Staff" className="xl:col-span-2" action={<Button onClick={() => setAddingStaff(true)}>Add staff</Button>}>
          {!staff.data ? (staff.error ? <ErrorState message={staff.error} onRetry={staff.reload} /> : <LoadingRows rows={4} />) : (
            <Table stack>
              <thead><tr><th>Name</th><th>Email</th><th>Role</th><th><span className="sr-only">Actions</span></th></tr></thead>
              <tbody>
                {staff.data.map(p => (
                  <tr key={p.id}>
                    <td className="font-medium">{p.name}</td>
                    <td data-label="Email" className="text-muted"><span className="min-w-0 break-words">{p.email}</span></td>
                    <td data-label="Role"><Tag tone={p.role === "admin" ? "accent" : "neutral"}>{capitalize(p.role)}</Tag></td>
                    <td className="row-actions text-right whitespace-nowrap">
                      {p.id !== me?.id && (p.role !== "admin" || me?.role === "admin") && <>
                      <Button variant="ghost" aria-label={`Reset password for ${p.name}`} onClick={() => setResetting(p)}>Reset password</Button>
                      <Button variant="ghost" aria-label={`Remove ${p.name}`} className="!text-danger" onClick={() => setRemoving(p)}>Remove</Button></>}</td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Panel>

        {can("activity") && <BackupsPanel />}
      </div>

      {addingStaff && <StaffFormDialog onClose={() => setAddingStaff(false)} onSaved={login => { setAddingStaff(false); setNewLogin(login); staff.reload(); }} />}
      {newLogin && <NewLoginDialog login={newLogin} onClose={() => setNewLogin(null)} />}
      {resetting && (
        <ConfirmDialog title={`Reset ${resetting.name}’s password?`} body="Their current password stops working, and you’ll get a temporary one to give them." confirmLabel="Reset password"
          run={async () => { setNewLogin(await staffService.resetPassword(resetting.id)); staff.reload(); }} onClose={() => setResetting(null)} />
      )}
      {removing && (
        <ConfirmDialog title={`Remove ${removing.name}?`} body="They won’t be able to sign in any more." confirmLabel="Remove"
          run={async () => { await staffService.remove(removing.id); toast.success(`${removing.name} removed.`); staff.reload(); }} onClose={() => setRemoving(null)} />
      )}
    </Page>
  );
}

function SaveBar({ dirty, busy, children }: { dirty: boolean; busy: boolean; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-end gap-3 px-4 sm:px-5 py-3 border-t border-divider">
      {dirty && <span className="mr-auto text-sm text-warn">Unsaved changes</span>}
      {children}
      <Button type="submit" variant="primary" disabled={!dirty} loading={busy}>Save</Button>
    </div>
  );
}
