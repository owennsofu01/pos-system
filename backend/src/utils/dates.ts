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
