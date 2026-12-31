import { useState } from "react";
import { Analytics, AnalyticsPeriod } from "../types/domain";
import { reportsService } from "../services/reports.service";
import { useLoad } from "../hooks/useLoad";
import { useSettings } from "../hooks/useSettings";
import { formatMoney } from "../utils/money";
import { METHOD_LABELS } from "../utils/labels";
import { cn } from "../utils/cn";
import { changeSince, Figures } from "../components/analytics/Figures";
import { Presentation, Slide } from "../components/analytics/Presentation";
import { BusyHours, clock, DAYS, hoursShown } from "../components/charts/BusyHours";
import { PaymentSplit } from "../components/charts/PaymentSplit";
import { ShareBars } from "../components/charts/ShareBars";
import { TrendChart } from "../components/charts/TrendChart";
import { Button } from "../components/ui/Button";
import { ChoiceChips } from "../components/ui/ChoiceChips";
import { Page } from "../components/ui/Page";
import { Panel } from "../components/ui/Panel";
import { EmptyState, ErrorState, LoadingRows } from "../components/ui/States";
import { Table } from "../components/ui/Table";

const PERIODS: AnalyticsPeriod[] = ["7d", "30d", "12w", "12m"];
const PERIOD_LABELS: Record<AnalyticsPeriod, string> = { "7d": "7 days", "30d": "30 days", "12w": "12 weeks", "12m": "12 months" };

function day(date: string) {
  return new Date(`${date}T00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}
const top = <T,>(rows: T[], pick: (r: T) => number): T => rows.reduce((a, b) => (pick(b) > pick(a) ? b : a));

export function AnalyticsPage() {
  const { settings } = useSettings();
  const [period, setPeriod] = useState<AnalyticsPeriod>("30d");
  const [asTable, setAsTable] = useState(false);
  const [presenting, setPresenting] = useState(false);
  const { data, error, loading, reload } = useLoad(() => reportsService.analytics(period), [period]);
  const money = (n: number) => formatMoney(n, settings.currency);
  const empty = data?.current.sales === 0;

  return (
    <Page title="Analytics" actions={<>
      <ChoiceChips label="Period" options={PERIODS} value={period} onChange={setPeriod} labelFor={p => PERIOD_LABELS[p]} />
      <div className="flex gap-2">
        <Button aria-pressed={asTable} disabled={!data || empty} onClick={() => setAsTable(v => !v)}>{asTable ? "Show charts" : "Show tables"}</Button>
        <Button variant="primary" disabled={!data || empty || loading || !!error} onClick={() => setPresenting(true)}>Present</Button>
      </div>
    </>}>
      {error ? <Panel><ErrorState message={error} onRetry={reload} /></Panel> : !data ? <Panel><LoadingRows /></Panel> : (
        // Keyed by period, so the charts animate again when it changes.
        <div key={data.period} aria-busy={loading} className={cn("flex flex-col gap-5 transition-opacity", loading && "opacity-50")}>
          {empty ? (
            <Panel>
              <EmptyState title={`No sales in the last ${PERIOD_LABELS[data.period]}`}>
                {data.period !== "12m" && <Button className="mt-3" onClick={() => setPeriod("12m")}>Show 12 months</Button>}
              </EmptyState>
            </Panel>
          ) : <>
            <p className="-mt-2 text-sm text-muted">{day(data.from)} to {day(data.to)}, compared with {day(data.prevFrom)} to {day(data.prevTo)}</p>
            <Panel className="p-4 sm:p-5">
              <Figures data={data} format={money} />
              <p className="mt-4 text-[13px] text-muted">Profit is before tax and leaves out keyed-in items.{data.costsGuessed && " Some sales here were made before costs were saved, so they use today’s cost prices."}</p>
            </Panel>
            {asTable ? <Tables data={data} money={money} /> : <Charts data={data} money={money} />}
          </>}
        </div>
      )}
      {presenting && data && <Presentation heading={`${settings.businessName}, ${day(data.from)} to ${day(data.to)}`} slides={slidesFor(data, money)} onClose={() => setPresenting(false)} />}
    </Page>
  );
}

type View = { data: Analytics; money: (n: number) => string };

const bars = (rows: Array<{ name: string; amount: number }>, money: View["money"]) =>
  rows.map(r => ({ label: r.name, value: money(r.amount), share: r.amount / (rows[0].amount || 1) }));

function Charts({ data, money }: View) {
  return <>
    <Panel heading="Sales over time"><div className="px-4 sm:px-5 pb-4"><TrendChart points={data.trend} format={money} /></div></Panel>
    <div className="grid gap-5 lg:grid-cols-2 items-start">
      <div className="grid gap-5 min-w-0">
        <Panel heading="Best sellers"><div className="px-4 sm:px-5 pb-5"><ShareBars rows={bars(data.products, money)} /></div></Panel>
        <Panel heading="Categories"><div className="px-4 sm:px-5 pb-5"><ShareBars rows={bars(data.categories, money)} /></div></Panel>
      </div>
      <div className="grid gap-5 min-w-0">
        <Panel heading="Busiest times"><div className="px-4 sm:px-5 pb-5"><BusyHours hours={data.hours} /></div></Panel>
        <Panel heading="Payment methods"><div className="px-4 sm:px-5 pb-4"><PaymentSplit payments={data.payments} format={money} /></div></Panel>
      </div>
    </div>
    <p className="text-sm text-muted">Best sellers and categories are before discounts and tax. Refunded sales aren’t included.</p>
  </>;
}

function Tables({ data, money }: View) {
  const hours = hoursShown(data.hours);
  return (
    <div className="grid gap-5 lg:grid-cols-2 items-start">
      <DataTable heading="Sales over time" head={["When", "Sales", "Before"]} rows={data.trend.map(t => [t.label, money(t.value), money(t.previousValue)])} />
      <div className="grid gap-5 min-w-0">
        <DataTable heading="Best sellers" head={["Product", "Units", "Sales"]} rows={data.products.map(p => [p.name, p.units, money(p.amount)])} />
        <DataTable heading="Categories" head={["Category", "Sales"]} rows={data.categories.map(c => [c.name, money(c.amount)])} />
        <DataTable heading="Payment methods" head={["Method", "Sales"]} rows={data.payments.map(p => [METHOD_LABELS[p.method], money(p.amount)])} />
      </div>
      <div className="lg:col-span-2 min-w-0">
        <DataTable heading="Busiest times (number of sales)" head={["Hour", ...DAYS.map(d => d.slice(0, 3))]}
          rows={hours.map(h => [clock(h), ...DAYS.map((_, d) => data.hours.find(x => x.day === d && x.hour === h)?.sales ?? 0)])} />
      </div>
    </div>
  );
}

function DataTable({ heading, head, rows }: { heading: string; head: string[]; rows: Array<Array<string | number>> }) {
  return (
    <Panel heading={heading}>
      <Table>
        <thead><tr>{head.map((h, i) => <th key={h} className={i ? "!text-right" : ""}>{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, n) => <tr key={n}>{r.map((c, i) => <td key={i} className={i ? "text-right tabular-nums" : ""}>{c}</td>)}</tr>)}</tbody>
      </Table>
    </Panel>
  );
}

// Each title says what the chart shows, so it makes sense from across a room.
function slidesFor(data: Analytics, money: View["money"]): Slide[] {
  const change = changeSince(data.current.revenue, data.previous.revenue);
  const best = top(data.trend, t => t.value);
  const busiest = top(data.hours, h => h.sales);
  const payment = top(data.payments, p => p.amount);
  const paid = data.payments.reduce((a, p) => a + p.amount, 0) || 1;
  const sold = data.categories.reduce((a, c) => a + c.amount, 0) || 1;

  return [
    { title: change === null ? `${money(data.current.revenue)} in sales` : change === 0 ? "Sales held steady" : `Sales are ${change > 0 ? "up" : "down"} ${Math.abs(change)}%`,
      content: <Figures data={data} format={money} large /> },
    { title: `Sales peaked ${data.period === "12w" ? "in the week of" : data.period === "12m" ? "in" : "on"} ${best.label.split(" to ")[0]}`,
      content: <TrendChart points={data.trend} format={money} height={Math.max(260, Math.min(520, window.innerHeight * 0.5))} /> },
    { title: `${data.products[0].name} is the best seller`, content: <ShareBars large rows={bars(data.products.slice(0, 6), money)} /> },
    { title: `${data.categories[0].name} makes up ${Math.round((data.categories[0].amount / sold) * 100)}% of sales`, content: <ShareBars large rows={bars(data.categories.slice(0, 6), money)} /> },
    { title: `Busiest on ${DAYS[busiest.day]}s, from ${clock(busiest.hour)}`, content: <BusyHours large hours={data.hours} /> },
    { title: `${Math.round((payment.amount / paid) * 100)}% of sales are paid by ${METHOD_LABELS[payment.method].toLowerCase()}`, content: <PaymentSplit large payments={data.payments} format={money} /> }
  ];
}
