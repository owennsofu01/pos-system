import { FormEvent, useState } from "react";
import { CashSession } from "../types/domain";
import { cashService } from "../services/cash.service";
import { useLoad } from "../hooks/useLoad";
import { useSettings } from "../hooks/useSettings";
import { useAuth } from "../hooks/useAuth";
import { toast } from "../store/toastStore";
import { errorText } from "../utils/errorText";
import { formatMoney } from "../utils/money";
import { Button } from "../components/ui/Button";
import { Dialog } from "../components/ui/Dialog";
import { Field, Input } from "../components/ui/Input";
import { Page } from "../components/ui/Page";
import { Panel } from "../components/ui/Panel";
import { EmptyState, ErrorState, LoadingRows } from "../components/ui/States";
import { Table } from "../components/ui/Table";
import { Tag } from "../components/ui/Tag";
import { Notice } from "../components/ui/Notice";

const expected = (s: CashSession) => s.openingCash + (s.cashSales ?? 0) - (s.cashRefunds ?? 0);
const difference = (s: CashSession) => Math.round(((s.countedCash ?? 0) - expected(s)) * 100) / 100;

function when(stamp: string) {
  const day = new Date(`${stamp.slice(0, 10)}T00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  return `${day}, ${stamp.slice(11, 16)}`;
}

export function CashUpPage() {
  const { settings } = useSettings();
  const { staff, can } = useAuth();
  const current = useLoad(cashService.current);
  const history = useLoad(cashService.history);
  const [opening, setOpening] = useState("");
  const [busy, setBusy] = useState(false);
  const [closing, setClosing] = useState<CashSession | null>(null);
  const money = (n: number) => formatMoney(n, settings.currency);
  const everyone = can("settings");

  function refresh() { void current.reload(); void history.reload(); }

  async function open(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      current.setData(await cashService.open(Number(opening)));
      setOpening("");
      toast.success("Till open.");
      void history.reload();
    } catch (err) {
      toast.error(errorText(err));
      refresh();
    } finally { setBusy(false); }
  }

  return (
    <Page title="Cash up">
      <Panel heading="Your till" className="max-w-xl">
        {current.loading && !current.data ? <LoadingRows rows={2} /> : current.error ? <ErrorState message={current.error} onRetry={current.reload} /> : current.data ? (
          <div className="px-4 sm:px-5 pb-5">
            <p>Open since {when(current.data.openedAt)}, starting with <strong>{money(current.data.openingCash)}</strong>.</p>
            <p className="mt-1 mb-4 text-sm text-muted">When you finish, count the cash in the drawer, then close the till.</p>
            <Button variant="primary" onClick={() => setClosing(current.data)}>Close till</Button>
          </div>
        ) : (
          <form onSubmit={open} className="px-4 sm:px-5 pb-5">
            <p className="mb-4 text-sm text-muted">Count the cash in the drawer before your first sale.</p>
            <div className="flex items-end gap-2">
              <Field label="Cash in the drawer" className="flex-1 max-w-60"><Input type="number" inputMode="decimal" min={0} step="0.01" required placeholder="0.00" value={opening} onChange={e => setOpening(e.target.value)} /></Field>
              <Button type="submit" variant="primary" loading={busy}>Open till</Button>
            </div>
          </form>
        )}
      </Panel>

      <Panel heading={everyone ? "All tills" : "Your past tills"}>
        {!history.data ? (history.error ? <ErrorState message={history.error} onRetry={history.reload} /> : <LoadingRows />) : history.data.length === 0 ? <EmptyState title="No tills opened yet" /> : (
          <Table stack>
            <thead><tr><th>Cashier</th><th>Opened</th><th>Closed</th><th className="!text-right">Expected</th><th className="!text-right">Counted</th><th className="!text-right">Difference</th><th className="md:max-xl:hidden">Note</th></tr></thead>
            <tbody>
              {history.data.map(s => (
                <tr key={s.id}>
                  <td className="font-medium">{s.staffName}</td>
                  <td data-label="Opened">{when(s.openedAt)}</td>
                  {s.closedAt ? <>
                    <td data-label="Closed"><span>{when(s.closedAt)}{s.closedBy !== s.staffName && <span className="block text-[13px] text-muted">by {s.closedBy}</span>}</span></td>
                    <td data-label="Expected" className="md:text-right">{money(expected(s))}</td>
                    <td data-label="Counted" className="md:text-right">{money(s.countedCash ?? 0)}</td>
                    <td data-label="Difference" className="md:text-right"><DifferenceTag value={difference(s)} money={money} /></td>
                    <td data-label="Note" className="text-muted md:max-xl:hidden"><span className="min-w-0 break-words">{s.note || "None"}</span></td>
                  </> : <>
                    <td data-label="Closed"><Tag tone="accent">Still open</Tag></td>
                    <td colSpan={4} className="row-actions text-right">{s.staffId !== staff?.id && <Button variant="ghost" aria-label={`Close ${s.staffName}’s till`} onClick={() => setClosing(s)}>Close till</Button>}</td>
                  </>}
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Panel>

      {closing && <CloseTillDialog session={closing} own={closing.staffId === staff?.id} money={money} onClosed={refresh} onClose={() => setClosing(null)} />}
    </Page>
  );
}

function DifferenceTag({ value, money }: { value: number; money: (n: number) => string }) {
  if (value === 0) return <Tag tone="good">Exact</Tag>;
  return <Tag tone={value < 0 ? "danger" : "warn"}>{money(Math.abs(value))} {value < 0 ? "short" : "over"}</Tag>;
}

// The expected amount appears only after counting, so the count is honest.
function CloseTillDialog({ session, own, money, onClosed, onClose }: {
  session: CashSession; own: boolean; money: (n: number) => string; onClosed: () => void; onClose: () => void;
}) {
  const [counted, setCounted] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<CashSession | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      setResult(await cashService.close(session.id, Number(counted), note));
      onClosed();
    } catch (err) { setError(errorText(err)); }
    finally { setBusy(false); }
  }

  if (result) {
    const rows: Array<[string, string]> = [
      ["Opening cash", money(result.openingCash)],
      ["Cash sales", money(result.cashSales ?? 0)],
      ...((result.cashRefunds ?? 0) > 0 ? [["Cash refunds", `−${money(result.cashRefunds!)}`] as [string, string]] : []),
      ["Expected", money(expected(result))],
      ["Counted", money(result.countedCash ?? 0)]
    ];
    return (
      <Dialog title="Till closed" onClose={onClose}>
        <dl className="flex flex-col gap-2">
          {rows.map(([label, value]) => <div key={label} className="flex justify-between"><dt className="text-muted">{label}</dt><dd className="font-medium">{value}</dd></div>)}
          <div className="flex justify-between items-center pt-3 border-t border-divider"><dt className="font-semibold">Difference</dt><dd><DifferenceTag value={difference(result)} money={money} /></dd></div>
        </dl>
        <Button variant="primary" className="w-full mt-5" onClick={onClose}>Done</Button>
      </Dialog>
    );
  }

  return (
    <Dialog title={own ? "Close your till" : `Close ${session.staffName}’s till`} onClose={() => !busy && onClose()}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <Field label="Cash counted" hint="Everything in the drawer, including the opening cash">
          <Input data-autofocus type="number" inputMode="decimal" min={0} step="0.01" required placeholder="0.00" value={counted} onChange={e => setCounted(e.target.value)} />
        </Field>
        <Field label="Note (optional)"><Input maxLength={300} value={note} onChange={e => setNote(e.target.value)} /></Field>
        {error && <Notice>{error}</Notice>}
        <p className="text-sm text-muted">You can’t change the count after closing.</p>
        <div className="flex justify-end gap-2">
          <Button onClick={onClose} disabled={busy}>Cancel</Button>
          <Button type="submit" variant="primary" loading={busy}>Close till</Button>
        </div>
      </form>
    </Dialog>
  );
}
