import { RangeReport, Settings } from "../types/domain";
import { buildReport } from "./reportModel";

export type ExportFormat = "excel" | "word";

// The Office libraries are large, so they load only when someone exports.
export async function exportReport(format: ExportFormat, report: RangeReport, settings: Settings, summary = ""): Promise<string> {
  const model = buildReport(report, settings, summary);
  const blob = format === "excel"
    ? await (await import("./excel")).reportToExcel(model, settings.currency)
    : await (await import("./word")).reportToWord(model, settings.currency);
  const name = `${model.fileName}.${format === "excel" ? "xlsx" : "docx"}`;

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return name;
}
