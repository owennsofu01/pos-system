import { useState } from "react";
import { Transaction } from "../../types/domain";
import { transactionsService } from "../../services/transactions.service";
import { errorText } from "../../utils/errorText";
import { refundAmount, refundable } from "../../utils/refund";
import { Dialog } from "../ui/Dialog";
import { Button } from "../ui/Button";
import { Field, Input } from "../ui/Input";
import { Notice } from "../ui/Notice";

export function RefundDialog({ tx, money, onClose, onDone }: { tx: Transaction; money: (n: number) => string; onClose: () => void; onDone: (amount: number) => void }) {
  const lines = tx.lines.filter(l => refundable(l) > 0);
  const all = Object.fromEntries(lines.map(l => [l.id!, refundable(l)]));
  const [qty, setQty] = useState<Record<number, number>>(lines.length === 1 && refundable(lines[0]) === 1 ? all : {});
  const [restock, setRestock] = useState(true);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const chosen = lines.filter(l => qty[l.id!] > 0);
  const amount = refundAmount(tx, qty);
  const everything = lines.every(l => qty[l.id!] === refundable(l));

  async function refund() {
    setBusy(true);
    setError("");
    try {
      await transactionsService.refund(tx.id, { items: chosen.map(l => ({ lineId: l.id!, qty: qty[l.id!] })), restock, note: note.trim() });
      onDone(amount);
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  }

  return (
    <Dialog title={`Refund ${tx.receiptNo}`} onClose={() => !busy && onClose()} width={480}>
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted">Choose what’s coming back.</p>
        <Button variant="ghost" onClick={() => setQty(everything ? {} : all)}>{everything ? "Clear" : "Select all"}</Button>
      </div>
      <ul className="mt-1 border-b border-divider">
        {lines.map(l => {
          const id = l.id!, max = refundable(l), n = qty[id] ?? 0;
          const set = (v: number) => setQty(q => ({ ...q, [id]: v }));
          return (
            <li key={id} className="flex items-center justify-between gap-3 py-2 border-t border-divider">
              <span className="min-w-0">
                <span className="block font-medium break-words">{l.name}</span>
                <span className="block text-[13px] text-muted">{money(l.unitPrice)} each{l.refundedQty > 0 && `, ${l.refundedQty} already refunded`}</span>
              </span>
              <span className="flex items-center flex-none">
                <Button aria-label={`Return one fewer ${l.name}`} className="w-11 !px-0 text-lg" disabled={n === 0} onClick={() => set(n - 1)}>−</Button>
                <span className="w-16 text-center text-sm" aria-live="polite"><b>{n}</b> of {max}</span>
                <Button aria-label={`Return one more ${l.name}`} className="w-11 !px-0 text-lg" disabled={n === max} onClick={() => set(n + 1)}>+</Button>
              </span>
            </li>
          );
        })}
      </ul>
      <label className="flex items-center gap-2.5 min-h-11 mt-2 text-sm cursor-pointer">
        <input type="checkbox" checked={restock} onChange={e => setRestock(e.target.checked)} />
        Put the items back in stock
      </label>
      {!restock && <p className="mb-2 text-[13px] text-muted">Use this for damaged or used items that can’t be sold again.</p>}
      <Field label="Reason (optional)"><Input maxLength={200} value={note} onChange={e => setNote(e.target.value)} /></Field>
      {(tx.discount > 0 || tx.tax > 0) && chosen.length > 0 && <p className="mt-3 text-[13px] text-muted">The refund includes its share of tax and any discount.</p>}
      {error && <Notice className="mt-3">{error}</Notice>}
      <div className="flex justify-end gap-2 mt-5">
        <Button data-autofocus onClick={onClose} disabled={busy}>Cancel</Button>
        <Button variant="danger" onClick={refund} loading={busy} disabled={chosen.length === 0}>{chosen.length ? `Refund ${money(amount)}` : "Refund"}</Button>
      </div>
    </Dialog>
  );
}
