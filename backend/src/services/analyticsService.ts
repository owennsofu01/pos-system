import { analyticsRepository, DayTotal, ItemTotal } from "../repositories/analyticsRepository";
import { AnalyticsPeriod, analyticsPeriods } from "../utils/dates";
import { round2 } from "../utils/money";
import { PaymentMethod } from "../types/domain";

const METHODS: PaymentMethod[] = ["cash", "card", "mobile_money"];
const sum = <T>(rows: T[], pick: (r: T) => number) => rows.reduce((a, r) => a + pick(r), 0);

// Keyed-in items have no known cost, so they can't count towards profit.
function figures(days: DayTotal[], items: ItemTotal[]) {
  const revenue = round2(sum(days, d => d.total));
  const sales = sum(days, d => d.sales);
  const known = items.filter(i => i.productId !== null);
  return {
    revenue, sales,
    averageSale: sales ? round2(revenue / sales) : 0,
    profit: round2(sum(known, i => i.amount - i.cost) - sum(days, d => d.discount))
  };
}

function byCategory(items: ItemTotal[]) {
  const totals = new Map<string, number>();
  for (const i of items) {
    const key = i.category ?? "Keyed in";
    totals.set(key, (totals.get(key) ?? 0) + i.amount);
  }
  const rows = [...totals].map(([name, amount]) => ({ name, amount: round2(amount) })).sort((a, b) => b.amount - a.amount);
  if (rows.length <= 8) return rows;
  return [...rows.slice(0, 7), { name: "All others", amount: round2(sum(rows.slice(7), r => r.amount)) }];
}

export const analyticsService = {
  async get(period: AnalyticsPeriod, now = new Date()) {
    const { current, previous } = analyticsPeriods(period, now);
    const from = current[0].from, to = current[current.length - 1].to;
    const prevFrom = previous[0].from, prevTo = previous[previous.length - 1].to;
    const [days, prevDays, items, prevItems, hours, methods] = await Promise.all([
      analyticsRepository.days(from, to), analyticsRepository.days(prevFrom, prevTo),
      analyticsRepository.items(from, to), analyticsRepository.items(prevFrom, prevTo),
      analyticsRepository.hours(from, to), analyticsRepository.methods(from, to)
    ]);
    const within = (rows: DayTotal[], b: { from: string; to: string }) =>
      round2(sum(rows.filter(d => d.date >= b.from && d.date <= b.to), d => d.total));

    return {
      period, from, to, prevFrom, prevTo,
      current: figures(days, items),
      previous: figures(prevDays, prevItems),
      trend: current.map((b, i) => ({
        label: b.label, value: within(days, b),
        previousLabel: previous[i].label, previousValue: within(prevDays, previous[i])
      })),
      products: items.slice(0, 8).map(i => ({ name: i.name, units: i.units, amount: round2(i.amount) })),
      categories: byCategory(items),
      hours,
      payments: METHODS.map(method => ({ method, amount: round2(methods.find(m => m.method === method)?.amount ?? 0) }))
    };
  }
};
