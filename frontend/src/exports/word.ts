import {
  AlignmentType, BorderStyle, Document, Footer, HeadingLevel, ImageRun, Packer, PageNumber, Paragraph,
  ShadingType, TabStopType, Table, TableCell, TableLayoutType, TableRow, TextRun, VerticalAlign, WidthType
} from "docx";
import { formatMoney } from "../utils/money";
import { COLORS, Kind, ReportModel, ReportTable, SUMMARY_NOTE, totalOf } from "./reportModel";

const PAGE_WIDTH = 9638; // A4 less 2cm margins, in twentieths of a point
const FONT = "Arial"; // also set on each run: some previewers ignore document defaults
const none = { style: BorderStyle.NONE, size: 0, color: "auto" };
const line = { style: BorderStyle.SINGLE, size: 4, color: COLORS.line };
const noBorders = { top: none, bottom: none, left: none, right: none, insideHorizontal: none, insideVertical: none };

export async function reportToWord(m: ReportModel, currencyCode: string): Promise<Blob> {
  const show = (v: string | number, kind: Kind) =>
    kind === "money" ? formatMoney(Number(v), currencyCode) : kind === "count" ? Number(v).toLocaleString("en-US") : String(v);

  const heading = (text: string) => new Paragraph({ heading: HeadingLevel.HEADING_2, keepNext: true, spacing: { before: 360, after: 120 }, children: [new TextRun(text)] });
  const quiet = (text: string, keepNext = false) => new Paragraph({ keepNext, spacing: { after: 100 }, children: [new TextRun({ font: FONT, text, size: 19, color: COLORS.muted })] });

  function cell(text: string, kind: Kind, width: number, style: "head" | "body" | "total") {
    return new TableCell({
      width: { size: width, type: WidthType.DXA },
      verticalAlign: VerticalAlign.CENTER,
      margins: { top: 70, bottom: 70, left: 110, right: 110 },
      borders: { top: none, left: none, right: none, bottom: style === "body" ? line : none },
      shading: style === "body" ? undefined : { type: ShadingType.CLEAR, color: "auto", fill: style === "head" ? COLORS.accent : COLORS.tint },
      children: [new Paragraph({
        alignment: kind === "text" ? AlignmentType.LEFT : AlignmentType.RIGHT,
        children: [new TextRun({ font: FONT, text, bold: style !== "body", color: style === "head" ? COLORS.white : COLORS.ink })]
      })]
    });
  }

  function section(t: ReportTable) {
    const out: Array<Paragraph | Table> = [heading(t.title)];
    if (t.note) out.push(quiet(t.note, true));
    if (t.rows.length === 0) return [...out, quiet("Nothing to show for this period.")];

    const rest = 1900;
    const widths = t.columns.map((_, i) => (i === 0 ? PAGE_WIDTH - rest * (t.columns.length - 1) : rest));
    const row = (values: string[], style: "head" | "body" | "total") =>
      new TableRow({ tableHeader: style === "head", cantSplit: true, children: values.map((v, i) => cell(v, t.columns[i].kind, widths[i], style)) });
    out.push(new Table({
      width: { size: PAGE_WIDTH, type: WidthType.DXA }, columnWidths: widths, layout: TableLayoutType.FIXED, borders: noBorders,
      rows: [
        row(t.columns.map(c => c.label), "head"),
        ...t.rows.map(r => row(r.map((v, i) => show(v, t.columns[i].kind)), "body")),
        row(t.columns.map((c, i) => (i === 0 ? t.totalLabel ?? "Total" : t.totals.includes(i) ? show(totalOf(t, i), c.kind) : "")), "total")
      ]
    }));
    return out;
  }

  // Headline figures: the two that matter most, then the rest in smaller type.
  const figureCell = (f: ReportModel["figures"][number], width: number, size: number) => new TableCell({
    width: { size: width, type: WidthType.DXA },
    borders: { top: none, left: none, right: none, bottom: none },
    margins: { top: 80, bottom: 80, left: 0, right: 120 },
    children: [
      new Paragraph({ children: [new TextRun({ font: FONT, text: f.label, size: 19, color: COLORS.muted })] }),
      new Paragraph({ children: [new TextRun({ font: FONT, text: show(f.value, f.kind), size, bold: true, color: COLORS.ink })] })
    ]
  });
  const figureTable = (figures: ReportModel["figures"], size: number) => {
    const width = Math.floor(PAGE_WIDTH / figures.length);
    return new Table({
      width: { size: PAGE_WIDTH, type: WidthType.DXA }, columnWidths: figures.map(() => width), layout: TableLayoutType.FIXED, borders: noBorders,
      rows: [new TableRow({ children: figures.map(f => figureCell(f, width, size)) })]
    });
  };

  const chart = await drawChart(m.sales, v => show(v, "money"));

  const doc = new Document({
    creator: m.business,
    title: `${m.business}: ${m.title}`,
    styles: {
      default: {
        document: { run: { font: FONT, size: 21, color: COLORS.ink } },
        title: { run: { font: FONT, size: 48, bold: true, color: COLORS.ink }, paragraph: { spacing: { before: 40, after: 60 } } },
        heading2: { run: { font: FONT, size: 27, bold: true, color: COLORS.ink } }
      }
    },
    sections: [{
      properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 } } },
      footers: {
        default: new Footer({
          children: [new Paragraph({
            tabStops: [{ type: TabStopType.RIGHT, position: PAGE_WIDTH }],
            children: [
              new TextRun({ font: FONT, text: `${m.business}, created ${m.generated}`, size: 17, color: COLORS.muted }),
              new TextRun({ font: FONT, children: ["\tPage ", PageNumber.CURRENT, " of ", PageNumber.TOTAL_PAGES], size: 17, color: COLORS.muted })
            ]
          })]
        })
      },
      children: [
        new Paragraph({ children: [new TextRun({ font: FONT, text: m.business, size: 24, bold: true, color: COLORS.accent })] }),
        new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun(m.title)] }),
        new Paragraph({
          spacing: { after: 240 }, border: { bottom: { ...line, space: 10 } },
          children: [new TextRun({ font: FONT, text: m.period, size: 23, color: COLORS.muted })]
        }),
        figureTable(m.figures.slice(0, 2), 44),
        figureTable(m.figures.slice(2), 27),
        ...(m.summary ? [heading("Summary"), new Paragraph({ spacing: { after: 80, line: 300 }, children: [new TextRun({ font: FONT, text: m.summary })] }), quiet(SUMMARY_NOTE)] : []),
        heading(m.sales.title),
        new Paragraph({ children: [new ImageRun({ type: "png", data: chart, transformation: { width: 640, height: 240 }, altText: { name: "chart", title: m.sales.title, description: m.sales.rows.map(r => `${r[0]}: ${show(r[1], "money")}`).join("; ") } })] }),
        ...m.tables.flatMap(section),
        new Paragraph({ spacing: { before: 300 }, children: [new TextRun({ font: FONT, text: `Refunded sales are not included. Amounts in ${m.currency}.`, size: 19, color: COLORS.muted })] })
      ]
    }]
  });
  return Packer.toBlob(doc);
}

async function drawChart(t: ReportTable, label: (v: number) => string): Promise<ArrayBuffer> {
  const W = 640, H = 240, scale = 3, top = 24, base = H - 26;
  const canvas = document.createElement("canvas");
  canvas.width = W * scale;
  canvas.height = H * scale;
  const g = canvas.getContext("2d")!;
  g.scale(scale, scale);
  g.fillStyle = `#${COLORS.white}`;
  g.fillRect(0, 0, W, H);
  g.textAlign = "center";
  g.font = "12px Arial, sans-serif";

  const values = t.rows.map(r => Number(r[1]));
  const peak = Math.max(...values);
  const slot = W / values.length, bar = Math.min(64, slot * 0.62);
  values.forEach((v, i) => {
    const x = slot * (i + 0.5), h = peak > 0 ? (v / peak) * (base - top) : 0;
    g.fillStyle = `#${v === peak && peak > 0 ? COLORS.accent : COLORS.bar}`;
    g.fillRect(x - bar / 2, base - h, bar, h);
    g.fillStyle = `#${COLORS.ink}`;
    g.fillText(label(v), x, base - h - 7);
    g.fillStyle = `#${COLORS.muted}`;
    g.fillText(String(t.rows[i][0]), x, H - 8);
  });
  g.fillStyle = `#${COLORS.line}`;
  g.fillRect(0, base, W, 1);

  const blob = await new Promise<Blob>((ok, fail) => canvas.toBlob(b => (b ? ok(b) : fail(new Error("Couldn’t draw the chart."))), "image/png"));
  return blob.arrayBuffer();
}
