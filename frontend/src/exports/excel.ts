import ExcelJS from "exceljs";
import { currencyFor } from "../utils/money";
import { COLORS, Kind, ReportModel, ReportTable, SUMMARY_NOTE, totalOf } from "./reportModel";

const argb = (hex: string) => ({ argb: `FF${hex}` });
const fill = (hex: string): ExcelJS.Fill => ({ type: "pattern", pattern: "solid", fgColor: argb(hex) });
const FONT = "Arial";

export async function reportToExcel(m: ReportModel, currencyCode: string): Promise<Blob> {
  const c = currencyFor(currencyCode);
  const formats: Record<Kind, string> = {
    text: "@", count: "#,##0",
    money: `"${c.symbol}${c.space ? " " : ""}"#,##0${c.code === "JPY" ? "" : ".00"}`
  };
  const book = new ExcelJS.Workbook();
  book.creator = m.business;
  book.created = new Date();

  function sheet(name: string) {
    const ws = book.addWorksheet(name, {
      views: [{ showGridLines: false }],
      pageSetup: { paperSize: 9, orientation: "portrait", fitToPage: true, fitToWidth: 1, fitToHeight: 0, horizontalCentered: true },
      headerFooter: { oddFooter: "&L&A&RPage &P of &N" }
    });
    ws.columns = [{ width: 34 }, { width: 18 }, { width: 18 }, { width: 18 }];
    ws.addRow([m.business]).font = { name: FONT, size: 11, color: argb(COLORS.muted) };
    ws.addRow([name === "Summary" ? m.title : name]).font = { name: FONT, size: 20, bold: true, color: argb(COLORS.ink) };
    ws.getRow(2).height = 30;
    ws.addRow([m.period]).font = { name: FONT, size: 11, color: argb(COLORS.muted) };
    ws.addRow([]);
    return ws;
  }

  function table(ws: ExcelJS.Worksheet, t: ReportTable, heading: boolean) {
    if (heading) {
      ws.addRow([t.title]).font = { name: FONT, size: 13, bold: true, color: argb(COLORS.ink) };
    }
    if (t.note) ws.addRow([t.note]).font = { name: FONT, size: 10, italic: true, color: argb(COLORS.muted) };

    const head = ws.addRow(t.columns.map(col => col.label));
    head.height = 22;
    t.columns.forEach((col, i) => {
      const cell = head.getCell(i + 1);
      cell.font = { name: FONT, size: 11, bold: true, color: argb(COLORS.white) };
      cell.fill = fill(COLORS.accent);
      cell.alignment = { vertical: "middle", horizontal: col.kind === "text" ? "left" : "right" };
    });

    if (t.rows.length === 0) {
      ws.addRow(["Nothing to show for this period."]).font = { name: FONT, size: 11, italic: true, color: argb(COLORS.muted) };
      ws.addRow([]);
      return;
    }

    const first = head.number + 1;
    for (const values of t.rows) {
      const row = ws.addRow(values);
      row.height = 19;
      t.columns.forEach((col, i) => {
        const cell = row.getCell(i + 1);
        cell.font = { name: FONT, size: 11, color: argb(COLORS.ink) };
        cell.numFmt = formats[col.kind];
        cell.alignment = { vertical: "middle", horizontal: col.kind === "text" ? "left" : "right" };
        cell.border = { bottom: { style: "thin", color: argb(COLORS.line) } };
      });
    }
    const last = first + t.rows.length - 1;

    // Real formulas, so the totals follow if someone edits a figure.
    const total = ws.addRow([t.totalLabel ?? "Total"]);
    total.height = 21;
    t.columns.forEach((col, i) => {
      const cell = total.getCell(i + 1);
      if (t.totals.includes(i)) {
        const letter = ws.getColumn(i + 1).letter;
        cell.value = { formula: `SUM(${letter}${first}:${letter}${last})`, result: totalOf(t, i) };
        cell.numFmt = formats[col.kind];
      }
      cell.font = { name: FONT, size: 11, bold: true, color: argb(COLORS.ink) };
      cell.fill = fill(COLORS.tint);
      cell.alignment = { vertical: "middle", horizontal: col.kind === "text" ? "left" : "right" };
    });

    if (t.bars !== undefined && totalOf(t, t.bars) > 0) {
      const letter = ws.getColumn(t.bars + 1).letter;
      ws.addConditionalFormatting({
        ref: `${letter}${first}:${letter}${last}`,
        // The typings leave out `color`, which the writer needs.
        rules: [{ type: "dataBar", priority: 1, gradient: false, cfvo: [{ type: "num", value: 0 }, { type: "max" }], color: argb(COLORS.bar) } as unknown as ExcelJS.DataBarRuleType]
      });
    }
    ws.addRow([]);
  }

  const summary = sheet("Summary");
  for (const f of m.figures) {
    const row = summary.addRow([f.label, f.value]);
    row.height = 21;
    row.getCell(1).font = { name: FONT, size: 11, color: argb(COLORS.muted) };
    row.getCell(2).font = { name: FONT, size: 12, bold: true, color: argb(COLORS.ink) };
    row.getCell(2).numFmt = formats[f.kind];
    row.getCell(2).alignment = { horizontal: "right" };
    [1, 2].forEach(i => { row.getCell(i).border = { bottom: { style: "thin", color: argb(COLORS.line) } }; });
  }
  summary.addRow([]);
  if (m.summary) {
    summary.addRow(["Summary"]).font = { name: FONT, size: 13, bold: true, color: argb(COLORS.ink) };
    const row = summary.addRow([m.summary]);
    summary.mergeCells(row.number, 1, row.number, 4);
    row.getCell(1).font = { name: FONT, size: 11, color: argb(COLORS.ink) };
    row.getCell(1).alignment = { wrapText: true, vertical: "top" };
    row.height = 16 * Math.ceil(m.summary.length / 90 + 1); // merged cells don't size themselves
    summary.addRow([SUMMARY_NOTE]).font = { name: FONT, size: 10, italic: true, color: argb(COLORS.muted) };
    summary.addRow([]);
  }
  const [payments, ...rest] = m.tables;
  table(summary, m.sales, true);
  table(summary, payments, true);
  summary.addRow([`Refunded sales are not included. Amounts in ${m.currency}. Created ${m.generated}.`]).font = { name: FONT, size: 10, italic: true, color: argb(COLORS.muted) };

  for (const t of rest) table(sheet(t.title), t, false);

  return new Blob([await book.xlsx.writeBuffer()], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
}
