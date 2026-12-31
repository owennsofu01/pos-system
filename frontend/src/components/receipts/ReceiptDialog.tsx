import { FormEvent, useState } from "react";
import { Customer, Settings, Transaction } from "../../types/domain";
import { formatMoney } from "../../utils/money";
import { errorText } from "../../utils/errorText";
import { METHOD_LABELS } from "../../utils/labels";
import { settingsService } from "../../services/settings.service";
import { Dialog } from "../ui/Dialog";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { Notice } from "../ui/Notice";

export function ReceiptDialog({ tx, settings, customers, onClose, justCharged }: {
  tx: Transaction; settings: Settings; customers: Customer[]; onClose: () => void; justCharged?: boolean;
}) {
  const money = (n: number) => formatMoney(n, settings.currency);
  const customer = customers.find(c => c.id === tx.customerId);
  const [emailTo, setEmailTo] = useState(customer?.email ?? "");
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [sending, setSending] = useState(false);

  async function sendEmail(e: FormEvent) {
    e.preventDefault();
    setSending(true);
    setResult(null);
    try { setResult(await settingsService.sendReceipt(emailTo, tx.receiptNo, settings.businessName)); }
    catch (err) { setResult({ ok: false, message: errorText(err) }); }
    finally { setSending(false); }
  }

  return (
    <Dialog title={justCharged ? "Sale complete" : `Receipt ${tx.receiptNo}`} onClose={onClose} width={420}>
      {justCharged && tx.changeDue > 0 && (
        <div className="flex items-baseline justify-between mb-4 px-4 py-3 rounded-lg bg-good-100 text-good">
          <span className="font-semibold">Change due</span><span className="text-2xl font-bold">{money(tx.changeDue)}</span>
        </div>
      )}
      <div className="receipt text-sm">
        <div className="text-center">
          <div className="text-lg font-bold">{settings.businessName}</div>
          <div className="text-muted">{tx.receiptNo} · {tx.date} {tx.time}</div>
        </div>
        <ul className="my-3 py-2 border-y border-dashed border-divider">
          {tx.lines.map((l, i) => (
            <li key={i} className="flex justify-between gap-4 py-1">
              <span>{l.qty} × {l.name}{l.qty > 1 && <span className="block text-muted text-[13px]">{money(l.unitPrice)} each</span>}{l.refundedQty > 0 && <span className="block text-muted text-[13px]">{l.refundedQty} refunded</span>}</span>
              <span>{money(l.unitPrice * l.qty)}</span>
            </li>
          ))}
        </ul>
        <Line label="Subtotal" value={money(tx.subtotal)} />
        {tx.discount > 0 && <Line label="Discount" value={`−${money(tx.discount)}`} />}
        <Line label="Tax" value={money(tx.tax)} />
        <div className="flex justify-between py-1 text-lg font-bold"><span>Total</span><span>{money(tx.total)}</span></div>
        <Line label={`Paid by ${METHOD_LABELS[tx.method].toLowerCase()}`} value={money(tx.paid)} />
        {tx.changeDue > 0 && <Line label="Change" value={money(tx.changeDue)} />}
        {tx.refundedTotal > 0 && <Line label="Refunded" value={`−${money(tx.refundedTotal)}`} />}
        {customer && <Line label="Customer" value={customer.name} />}
        {tx.pointsEarned > 0 && <Line label="Points earned" value={String(tx.pointsEarned)} />}
        {settings.receiptFooter && <p className="mt-3 text-center text-muted">{settings.receiptFooter}</p>}
      </div>

      <form onSubmit={sendEmail} className="flex gap-2 mt-5">
        <Input type="email" required aria-label="Email receipt to" placeholder="Email receipt to" value={emailTo} onChange={e => setEmailTo(e.target.value)} />
        <Button type="submit" loading={sending}>Send</Button>
      </form>
      {result && <Notice tone={result.ok ? "good" : "danger"} className="mt-2">{result.message}</Notice>}
      <div className="grid grid-cols-2 gap-2 mt-3">
        <Button onClick={() => window.print()}>Print</Button>
        <Button variant="primary" data-autofocus onClick={onClose}>{justCharged ? "New sale" : "Done"}</Button>
      </div>
    </Dialog>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return <div className="flex justify-between gap-4 py-0.5"><span className="text-muted">{label}</span><span>{value}</span></div>;
}
