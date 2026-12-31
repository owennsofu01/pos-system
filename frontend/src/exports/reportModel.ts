import { palette } from "../theme";
import { RangeReport, Settings } from "../types/domain";
import { currencyFor } from "../utils/money";

export type Kind = "text" | "count" | "money";
export interface ReportTable { title: string; note?: string; columns: Array<{ label: string; kind: Kind }>; rows: Array<Array<string | number>>; totals: number[]; totalLabel?: string; bars?: number }
export interface ReportModel {
  business: string; title: string; period: string; generated: string; fileName: string; currency: string;
  figures: Array<{ label: string; value: number; kind: Kind }>;
  summary: string; sales: ReportTable; tables: ReportTable[];
}

const UNIT = { Daily: "day", Weekly: "week", Monthly: "month" };

const longDate = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
};

// One description of the report, so Excel and Word always say the same thing.
// `totals` lists the columns that can be added up; `bars` the one worth drawing.
export function buildReport(r: RangeReport, settings: Settings, summary: string, now = new Date()): ReportModel {
  const unit = UNIT[r.range];
  const c = currencyFor(settings.currency);
  return {
    business: settings.businessName,
    title: `${r.range} sales report`,
    period: `${longDate(r.from)} to ${longDate(r.to)}`,
    generated: now.toLocaleString("en-GB", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" }),
    fileName: `${r.range} sales report ${r.from} to ${r.to}`,
    currency: `${c.code} (${c.symbol})`,
    figures: [
      { label: "Total sales", value: r.sum, kind: "money" },
      { label: "Number of sales", value: r.salesCount, kind: "count" },
      { label: `Average per ${unit}`, value: r.average, kind: "money" },
      { label: "Tax included", value: r.tax, kind: "money" },
      { label: "Discounts given", value: r.discounts, kind: "money" }
    ],
    summary,
    sales: { title: `Sales by ${unit}`, columns: [{ label: unit[0].toUpperCase() + unit.slice(1), kind: "text" }, { label: "Sales", kind: "money" }], rows: r.rows, totals: [1], bars: 1 },
    tables: [
      { title: "Payment methods", columns: [{ label: "Method", kind: "text" }, { label: "Amount", kind: "money" }], rows: r.payments.map(p => [p.label, p.amount]), totals: [1] },
      { title: "Top sellers", totalLabel: "Total of these products", note: "Up to 10 products. Before discounts and tax.", columns: [{ label: "Product", kind: "text" }, { label: "Units", kind: "count" }, { label: "Sales", kind: "money" }], rows: r.topSellers.map(t => [t.name, t.units, t.revenue]), totals: [1, 2], bars: 2 },
      { title: "Slow movers", totalLabel: "Total of these products", note: "Up to 10 products in stock but not sold in this period.", columns: [{ label: "Product", kind: "text" }, { label: "In stock", kind: "count" }, { label: "Cost tied up", kind: "money" }], rows: r.slowMovers.map(p => [p.name, p.qty, p.value]), totals: [1, 2], bars: 2 },
      { title: "Staff", columns: [{ label: "Cashier", kind: "text" }, { label: "Sales", kind: "count" }, { label: "Total", kind: "money" }, { label: "Average sale", kind: "money" }], rows: r.staffPerformance.map(m => [m.name, m.count, m.total, m.avg]), totals: [1, 2], bars: 2 }
    ]
  };
}

export const SUMMARY_NOTE = "Written by AI from the figures in this report.";

export const totalOf = (t: ReportTable, col: number) => Math.round(t.rows.reduce((a, r) => a + Number(r[col]), 0) * 100) / 100;

// Office files want colours without the #.
const hex = (c: string) => c.slice(1).toUpperCase();
export const COLORS = {
  ink: hex(palette.ink), muted: hex(palette.muted.DEFAULT), accent: hex(palette.accent.DEFAULT), tint: hex(palette.accent[100]),
  line: hex(palette.divider.DEFAULT), bar: hex(palette.accent[300]), white: hex(palette.surface)
};
