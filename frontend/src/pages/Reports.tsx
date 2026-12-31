import { useEffect, useRef, useState } from "react";
import { reportsService } from "../services/reports.service";
import { aiService } from "../services/ai.service";
import { useSettings } from "../hooks/useSettings";
import { useLoad } from "../hooks/useLoad";
import { formatMoney } from "../utils/money";
import { errorText } from "../utils/errorText";
import { toast } from "../store/toastStore";
import { exportReport, ExportFormat } from "../exports";
import { Button } from "../components/ui/Button";
import { Page } from "../components/ui/Page";
import { Panel } from "../components/ui/Panel";
import { ChoiceChips } from "../components/ui/ChoiceChips";
import { Table } from "../components/ui/Table";
import { ErrorState, LoadingRows } from "../components/ui/States";
import { ColumnChart } from "../components/charts/ColumnChart";
import { ShareBars } from "../components/charts/ShareBars";
import { cn } from "../utils/cn";

const RANGES = ["Daily", "Weekly", "Monthly"] as const;
type Range = (typeof RANGES)[number];
const PER: Record<Range, string> = { Daily: "day", Weekly: "week", Monthly: "month" };

export function ReportsPage() {
  const { settings } = useSettings();
  const [range, setRange] = useState<Range>("Daily");
  const { data: report, error, loading, reload } = useLoad(() => reportsService.range(range), [range]);
  const money = (n: number) => formatMoney(n, settings.currency);

  const [summary, setSummary] = useState("");
  const [writing, setWriting] = useState(false);
  const shown = useRef(report);
  shown.current = report;
  useEffect(() => setSummary(""), [report]); // a summary only fits the figures it was written from

  async function writeSummary() {
    if (!report) return;
    setWriting(true);
    try {
      const text = (await aiService.reportSummary(report.range)).summary;
      if (shown.current === report) setSummary(text);
    } catch (err) { toast.error(errorText(err)); }
    finally { setWriting(false); }
  }

  const [exporting, setExporting] = useState<ExportFormat | null>(null);

  async function download(format: ExportFormat) {
    if (!report) return;
    setExporting(format);
    try { toast.success(`Downloaded ${await exportReport(format, report, settings, summary)}`); }
    catch (err) { toast.error(`The report wasn’t exported. ${errorText(err)}`); }
    finally { setExporting(null); }
  }
  const cantExport = !report || loading || !!error || !!exporting;

  return (
    <Page title="Reports" actions={
      <>
        <ChoiceChips label="Period" options={RANGES} value={range} onChange={setRange} />
        <div className="flex gap-2 w-full sm:w-auto">
          <Button className="flex-1 sm:flex-none whitespace-nowrap" disabled={cantExport} loading={exporting === "excel"} onClick={() => download("excel")}>Export to Excel</Button>
          <Button className="flex-1 sm:flex-none whitespace-nowrap" disabled={cantExport} loading={exporting === "word"} onClick={() => download("word")}>Export to Word</Button>
        </div>
      </>
    }>
      {error ? <Panel><ErrorState message={error} onRetry={reload} /></Panel> : !report ? <Panel><LoadingRows /></Panel> : (
        <div aria-busy={loading} className={cn("flex flex-col gap-5 transition-opacity", loading && "opacity-50")}>
          <Panel className="p-5">
            <div className="flex flex-wrap gap-x-10 gap-y-3 mb-5">
              <div><div className="text-sm text-muted">Total sales</div><div className="text-3xl font-bold leading-tight">{money(report.sum)}</div></div>
              <div><div className="text-sm text-muted">Average per {PER[range]}</div><div className="text-3xl font-bold leading-tight">{money(report.average)}</div></div>
              <div><div className="text-sm text-muted">Sales made</div><div className="text-3xl font-bold leading-tight">{report.salesCount}</div></div>
            </div>
            <div className="hidden md:block"><ColumnChart labelAll={report.rows.length <= 8} columns={report.rows.map(([label, value]) => ({ label, value }))} format={money} /></div>
            <div className="md:hidden"><ShareBars rows={report.rows.map(([label, value]) => ({ label, value: money(value), share: value / (report.peak || 1) }))} /></div>
          </Panel>

          <Panel heading="Summary" action={<Button className="-my-2" loading={writing} disabled={loading} onClick={writeSummary}>{summary ? "Write again" : "Write with AI"}</Button>}>
            <div className="px-4 sm:px-5 pb-4 text-sm" aria-live="polite">
              {summary ? <><p className="text-[15px] max-w-[75ch] whitespace-pre-line">{summary}</p><p className="mt-2 text-muted">Written by AI, so check it against the figures. It will be included when you export.</p></>
                : <p className="text-muted">Get a short written summary of this report. It will be included when you export.</p>}
            </div>
          </Panel>

          <div className="grid gap-5 lg:grid-cols-2 2xl:grid-cols-3 items-start">
            <ReportTable heading="Top sellers" head={["Product", "Units", "Sales"]} rows={report.topSellers.map(t => [t.name, t.units, money(t.revenue)])} />
            <ReportTable heading="Slow movers" head={["Product", "In stock", "Cost tied up"]} rows={report.slowMovers.map(p => [p.name, p.qty, money(p.value)])} />
            <ReportTable heading="Staff" head={["Cashier", "Sales", "Total", "Average"]} rows={report.staffPerformance.map(m => [m.name, m.count, money(m.total), money(m.avg)])} />
          </div>
        </div>
      )}
    </Page>
  );
}

function ReportTable({ heading, head, rows }: { heading: string; head: string[]; rows: Array<Array<string | number>> }) {
  return (
    <Panel heading={heading}>
      {rows.length === 0 ? <p className="px-5 pb-5 text-sm text-muted">Nothing to show for this period.</p> : (
        <Table>
          <thead><tr>{head.map((h, i) => <th key={h} className={i ? "!text-right" : ""}>{h}</th>)}</tr></thead>
          <tbody>{rows.map(r => <tr key={r[0]}>{r.map((c, i) => <td key={i} className={i ? "text-right" : ""}>{c}</td>)}</tr>)}</tbody>
        </Table>
      )}
    </Panel>
  );
}
