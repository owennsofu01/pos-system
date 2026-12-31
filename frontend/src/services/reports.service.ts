import { api, unwrap } from "./api";
import { Analytics, AnalyticsPeriod, DashboardReport, RangeReport } from "../types/domain";

export const reportsService = {
  dashboard: () => unwrap<DashboardReport>(api.get("/reports/dashboard")),
  analytics: (period: AnalyticsPeriod) => unwrap<Analytics>(api.get("/reports/analytics", { params: { period } })),
  range: (range: "Daily" | "Weekly" | "Monthly") => unwrap<RangeReport>(api.get("/reports/range", { params: { range } }))
};
