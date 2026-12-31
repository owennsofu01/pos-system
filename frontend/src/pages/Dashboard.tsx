import { Link } from "react-router-dom";
import { reportsService } from "../services/reports.service";
import { channelsService } from "../services/channels.service";
import { useSettings } from "../hooks/useSettings";
import { useLoad } from "../hooks/useLoad";
import { useAuth } from "../hooks/useAuth";
import { formatMoney } from "../utils/money";
import { METHOD_LABELS, capitalize, plural } from "../utils/labels";
import { Page } from "../components/ui/Page";
import { Panel } from "../components/ui/Panel";
import { EmptyState, ErrorState, LoadingRows } from "../components/ui/States";
import { ColumnChart } from "../components/charts/ColumnChart";
import { PaymentSplit } from "../components/charts/PaymentSplit";
import { ShareBars } from "../components/charts/ShareBars";
import { Table } from "../components/ui/Table";
import { Tag } from "../components/ui/Tag";

export function DashboardPage() {
  const { settings } = useSettings();
  const { can } = useAuth();
  const { data: report, error, reload } = useLoad(reportsService.dashboard);
  const { data: channels } = useLoad(channelsService.list);
  const money = (n: number) => formatMoney(n, settings.currency);

  if (!report) return <Page title="Today"><Panel>{error ? <ErrorState message={error} onRetry={reload} /> : <LoadingRows />}</Panel></Page>;

  const figures = [
    { label: "Average basket", value: money(report.averageBasket) },
    { label: "Units sold", value: String(report.unitsSold) },
    { label: "Refunds", value: String(report.refundedCount) }
  ];

  return (
    <Page title="Today">
      <Panel className="grid lg:grid-cols-[280px_minmax(0,1fr)]">
        <div className="p-5 flex flex-col gap-5 border-b lg:border-b-0 lg:border-r border-divider">
          <div>
            <div className="text-sm text-muted">Sales</div>
            <div className="text-4xl font-bold leading-tight">{money(report.revenue)}</div>
            <div className="text-sm text-muted">from {plural(report.transactionCount - report.refundedCount, "sale")}</div>
          </div>
          <dl className="grid grid-cols-3 lg:grid-cols-1 gap-3 text-sm">
            {figures.map(f => (
              <div key={f.label} className="lg:flex lg:justify-between"><dt className="text-muted">{f.label}</dt><dd className="font-semibold">{f.value}</dd></div>
            ))}
          </dl>
        </div>
        <div className="p-5 min-w-0">
          <h2 className="text-base mb-3">Sales by hour</h2>
          <ColumnChart columns={report.hourly.buckets.map(b => ({ label: b.label.slice(0, 2), value: b.total }))} format={money} />
        </div>
      </Panel>

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3 items-start">
        <Panel heading="Categories">
          <div className="px-4 sm:px-5 pb-5">
            {report.byCategory.rows.length ? <ShareBars rows={report.byCategory.rows.map(r => ({ label: r.label, value: money(r.amount), share: r.amount / (report.byCategory.total || 1) }))} /> : <p className="text-sm text-muted">No sales yet today.</p>}
          </div>
        </Panel>
        <Panel heading="Payment methods">
          <div className="px-4 sm:px-5 pb-5">{report.revenue > 0 ? <PaymentSplit payments={report.paymentBreakdown} format={money} /> : <p className="text-sm text-muted">No sales yet today.</p>}</div>
        </Panel>
        <Panel heading="Top sellers" className="md:col-span-2 xl:col-span-1">
          {report.topSellers.length ? (
            <Table>
              <thead><tr><th>Product</th><th className="!text-right">Units</th><th className="!text-right">Sales</th></tr></thead>
              <tbody>{report.topSellers.map(t => <tr key={t.name}><td>{t.name}</td><td className="text-right">{t.units}</td><td className="text-right">{money(t.revenue)}</td></tr>)}</tbody>
            </Table>
          ) : <p className="px-5 pb-5 text-sm text-muted">No sales yet today.</p>}
        </Panel>
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px] items-start">
        <Panel heading="Latest sales" action={can("transactions") && <Link to="/transactions" className="btn btn-ghost -my-2">See all</Link>}>
          {report.recentTx.length === 0 ? <EmptyState title="No sales yet" /> : (
            <Table stack>
              <thead><tr><th>Receipt</th><th>Time</th><th>Cashier</th><th>Paid by</th><th className="!text-right">Total</th><th>Status</th></tr></thead>
              <tbody>
                {report.recentTx.map(t => (
                  <tr key={t.id}>
                    <td className="font-medium">{t.receiptNo}</td>
                    <td data-label="Time">{t.time}</td>
                    <td data-label="Cashier">{t.cashierName}</td>
                    <td data-label="Paid by">{METHOD_LABELS[t.method]}</td>
                    <td data-label="Total" className="md:text-right font-medium">{money(t.total)}</td>
                    <td data-label="Status"><Tag tone={t.status === "refunded" ? "warn" : "good"}>{capitalize(t.status)}</Tag></td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Panel>
        <Panel heading="Messages" action={<Link to="/messages" className="btn btn-ghost -my-2">Open</Link>}>
          <ul className="px-4 sm:px-5 pb-3">
            {channels?.map(c => (
              <li key={c.id} className="py-2.5 border-t border-divider/60">
                <div className="flex justify-between gap-2 text-sm"><span className="font-medium">{c.name}</span>{c.unread > 0 && <Tag tone="accent">{c.unread} new</Tag>}</div>
                <div className="text-sm text-muted truncate">{c.preview}</div>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </Page>
  );
}
