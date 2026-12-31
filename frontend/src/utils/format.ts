// MySQL timestamps come back as "YYYY-MM-DD HH:MM:SS" (dateStrings: true in
// the backend pool config) — slicing avoids a timezone-converting Date parse
// when all we want is the clock reading the server already recorded.
export function formatClock(occurredAt: string): string {
  return occurredAt.slice(11, 16);
}

// "2026-12-31 14:05:00" → "31 Dec 2026"
export function formatDay(at: string): string {
  const [y, m, d] = at.slice(0, 10).split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}
