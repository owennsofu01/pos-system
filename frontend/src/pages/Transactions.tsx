import { useState } from "react";
import { Customer, Transaction } from "../types/domain";
import { transactionsService } from "../services/transactions.service";
import { customersService } from "../services/customers.service";
import { useSettings } from "../hooks/useSettings";
import { useAuth } from "../hooks/useAuth";
import { useLoad } from "../hooks/useLoad";
import { refreshStock } from "../store/stockStore";
import { toast } from "../store/toastStore";
import { formatMoney } from "../utils/money";
import { METHOD_LABELS, capitalize } from "../utils/labels";
import { Page } from "../components/ui/Page";
import { Panel } from "../components/ui/Panel";
import { Table } from "../components/ui/Table";
import { Tag } from "../components/ui/Tag";
import { Button } from "../components/ui/Button";
import { EmptyState, ErrorState, LoadingRows } from "../components/ui/States";
import { RefundDialog } from "../components/receipts/RefundDialog";
import { ReceiptDialog } from "../components/receipts/ReceiptDialog";

export function TransactionsPage() {
  const { settings } = useSettings();
  const { can } = useAuth();
  const { data: rows, error, reload } = useLoad(transactionsService.list);
  const { data: customers } = useLoad<Customer[]>(() => (can("customers") ? customersService.list() : Promise.resolve([])));
  const [viewing, setViewing] = useState<Transaction | null>(null);
  const [refunding, setRefunding] = useState<Transaction | null>(null);
  const money = (n: number) => formatMoney(n, settings.currency);

  return (
    <Page title="Transactions">
      <Panel>
        {!rows ? (error ? <ErrorState message={error} onRetry={reload} /> : <LoadingRows />) : rows.length === 0 ? <EmptyState title="No sales yet">Completed sales will appear here.</EmptyState> : (
          <Table stack>
            <thead><tr><th>Receipt</th><th>Date</th><th>Cashier</th><th className="md:max-xl:hidden">Paid by</th><th className="!text-right md:max-xl:hidden">Items</th><th className="!text-right">Total</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>
              {rows.map(t => (
                <tr key={t.id}>
                  <td className="font-medium whitespace-nowrap">{t.receiptNo}</td>
                  <td data-label="Date" className="text-muted xl:whitespace-nowrap"><span><span className="whitespace-nowrap">{t.date}</span> {t.time}</span></td>
                  <td data-label="Cashier">{t.cashierName}</td>
                  <td data-label="Paid by" className="md:max-xl:hidden">{METHOD_LABELS[t.method]}</td>
                  <td data-label="Items" className="md:text-right md:max-xl:hidden">{t.lines.reduce((a, l) => a + l.qty, 0)}</td>
                  <td data-label="Total" className="md:text-right font-medium">{money(t.total)}{t.status !== "refunded" && t.refundedTotal > 0 && <span className="block text-[13px] font-normal text-muted">{money(t.refundedTotal)} refunded</span>}</td>
                  <td data-label="Status"><Tag tone={t.status === "refunded" || t.lines.some(l => l.refundedQty > 0) ? "warn" : "good"}>{t.status !== "refunded" && t.lines.some(l => l.refundedQty > 0) ? "Part refunded" : capitalize(t.status)}</Tag></td>
                  <td className="row-actions text-right whitespace-nowrap">
                    <Button variant="ghost" aria-label={`View receipt ${t.receiptNo}`} onClick={() => setViewing(t)}>Receipt</Button>
                    {t.status !== "refunded" && <Button variant="ghost" aria-label={`Refund ${t.receiptNo}`} className="!text-danger" onClick={() => setRefunding(t)}>Refund</Button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Panel>

      {viewing && <ReceiptDialog tx={viewing} settings={settings} customers={customers ?? []} onClose={() => setViewing(null)} />}
      {refunding && (
        <RefundDialog tx={refunding} money={money} onClose={() => setRefunding(null)}
          onDone={amount => { toast.success(`${money(amount)} refunded on ${refunding.receiptNo}.`); setRefunding(null); reload(); refreshStock(); }} />
      )}
    </Page>
  );
}
