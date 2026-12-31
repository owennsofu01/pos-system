// Calendar dates on the shop's own clock. toISOString() is UTC, which puts
// evening sales on the wrong day anywhere away from Greenwich.
export function localDate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function localDateTime(d: Date): string {
  const two = (n: number) => String(n).padStart(2, "0");
  return `${localDate(d)} ${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}`;
}

export type Range = "Daily" | "Weekly" | "Monthly";
export interface Bucket { label: string; from: string; to: string }

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const dayLabel = (d: Date) => `${d.getDate()} ${MONTHS[d.getMonth()]}`;

// Oldest first, ending with the period in progress: 7 days, 6 weeks (Monday
// to Sunday, labelled by the Monday) or 6 months.
export function buckets(range: Range, now: Date): Bucket[] {
  const y = now.getFullYear(), m = now.getMonth(), d = now.getDate();
  const make = (label: string, from: Date, to: Date): Bucket => ({ label, from: localDate(from), to: localDate(to) });

  if (range === "Daily") {
    return [6, 5, 4, 3, 2, 1, 0].map(n => {
      const day = new Date(y, m, d - n);
      return make(n === 0 ? "Today" : dayLabel(day), day, day);
    });
  }
  if (range === "Weekly") {
    const monday = d - ((now.getDay() + 6) % 7);
    return [5, 4, 3, 2, 1, 0].map(n => {
      const start = new Date(y, m, monday - n * 7);
      return make(n === 0 ? "This week" : dayLabel(start), start, new Date(y, m, monday - n * 7 + 6));
    });
  }
  return [5, 4, 3, 2, 1, 0].map(n => {
    const start = new Date(y, m - n, 1);
    return make(MONTHS[start.getMonth()], start, new Date(y, m - n + 1, 0));
  });
}

export const ANALYTICS_PERIODS = ["7d", "30d", "12w", "12m"] as const;
export type AnalyticsPeriod = (typeof ANALYTICS_PERIODS)[number];

// The period up to today, split into chart points, and the one just before it
// split the same way. For 12 months the earlier one stops at today's date last
// year, so a part-finished month is compared with the same part.
export function analyticsPeriods(period: AnalyticsPeriod, now: Date): { current: Bucket[]; previous: Bucket[] } {
  const y = now.getFullYear(), m = now.getMonth(), d = now.getDate();

  if (period === "12m") {
    const months = (yearsBack: number) => Array.from({ length: 12 }, (_, i) => {
      const start = new Date(y - yearsBack, m - 11 + i, 1);
      const lastDay = new Date(y - yearsBack, m - 10 + i, 0).getDate();
      const end = new Date(start.getFullYear(), start.getMonth(), i === 11 ? Math.min(d, lastDay) : lastDay);
      return { label: `${MONTHS[start.getMonth()]} ${start.getFullYear()}`, from: localDate(start), to: localDate(end) };
    });
    return { current: months(0), previous: months(1) };
  }

  const size = period === "12w" ? 7 : 1;
  const count = period === "7d" ? 7 : period === "30d" ? 30 : 12;
  const run = (daysBack: number) => Array.from({ length: count }, (_, i) => {
    const end = d - daysBack - (count - 1 - i) * size;
    const start = new Date(y, m, end - size + 1), last = new Date(y, m, end);
    return { label: size === 1 ? dayLabel(start) : `${dayLabel(start)} to ${dayLabel(last)}`, from: localDate(start), to: localDate(last) };
  });
  return { current: run(0), previous: run(count * size) };
}
