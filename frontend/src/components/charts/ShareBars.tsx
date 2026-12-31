// Labelled horizontal bars, used for categories, payment methods and, on
// phones, report periods.
export function ShareBars({ rows }: { rows: Array<{ label: string; value: string; share: number }> }) {
  return (
    <div className="flex flex-col gap-3.5">
      {rows.map(r => (
        <div key={r.label}>
          <div className="flex justify-between gap-3 text-sm mb-1"><span className="font-medium">{r.label}</span><span className="text-muted">{r.value}</span></div>
          <div className="h-2 rounded-sm bg-bg overflow-hidden"><div className="h-full rounded-sm bg-accent" style={{ width: `${Math.min(100, r.share * 100)}%` }} /></div>
        </div>
      ))}
    </div>
  );
}
