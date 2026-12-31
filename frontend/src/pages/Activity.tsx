import { useEffect, useState } from "react";
import { ActivityEntry, ActivityKind } from "../types/domain";
import { adminService } from "../services/admin.service";
import { useLoad } from "../hooks/useLoad";
import { toast } from "../store/toastStore";
import { errorText } from "../utils/errorText";
import { formatClock, formatDay } from "../utils/format";
import { Page } from "../components/ui/Page";
import { Panel } from "../components/ui/Panel";
import { Button } from "../components/ui/Button";
import { ChoiceChips } from "../components/ui/ChoiceChips";
import { EmptyState, ErrorState, LoadingRows } from "../components/ui/States";

const KINDS: Record<ActivityKind | "all", string> = {
  all: "Everything", refund: "Refunds", discount: "Discounts", product: "Products", stock: "Stock",
  till: "Tills", staff: "Staff", settings: "Settings", backup: "Backups"
};
const PAGE = 50;

export function ActivityPage() {
  const [kind, setKind] = useState<ActivityKind | "all">("all");
  const { data, setData, error, loading, reload } = useLoad(() => adminService.activity(kind), [kind]);
  const [more, setMore] = useState(true);
  const [busy, setBusy] = useState(false);
  useEffect(() => setMore(true), [kind]);

  async function older() {
    if (!data?.length) return;
    setBusy(true);
    try {
      const next = await adminService.activity(kind, data[data.length - 1].id);
      setData([...data, ...next]);
      setMore(next.length === PAGE);
    } catch (err) { toast.error(errorText(err)); }
    finally { setBusy(false); }
  }

  const days = new Map<string, ActivityEntry[]>();
  for (const e of data ?? []) days.set(e.at.slice(0, 10), [...(days.get(e.at.slice(0, 10)) ?? []), e]);

  return (
    <Page title="Activity">
      <ChoiceChips label="Show" scroll options={Object.keys(KINDS) as Array<ActivityKind | "all">} value={kind} onChange={setKind} labelFor={k => KINDS[k]} />
      <Panel className="mt-4" aria-busy={loading}>
        {error ? <ErrorState message={error} onRetry={reload} /> : !data || loading ? <LoadingRows /> : data.length === 0 ? (
          <EmptyState title="Nothing recorded yet">Refunds, discounts and changes to products, stock, staff and settings are listed here.</EmptyState>
        ) : <>
          {[...days].map(([date, entries]) => (
            <section key={date}>
              <h2 className="px-4 sm:px-5 py-2 text-sm bg-bg text-muted">{formatDay(date)}</h2>
              <ul>
                {entries.map(e => (
                  <li key={e.id} className="grid grid-cols-[3.25rem_minmax(0,1fr)] sm:grid-cols-[3.25rem_9rem_minmax(0,1fr)] gap-x-3 px-4 sm:px-5 py-3 border-t border-divider/60 text-sm">
                    <span className="text-muted">{formatClock(e.at)}</span>
                    <span className="font-medium break-words">{e.staffName}</span>
                    <span className="col-start-2 sm:col-start-3 break-words">{e.summary}</span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
          {more && data.length >= PAGE && <div className="p-3 text-center border-t border-divider"><Button onClick={older} loading={busy}>Show older</Button></div>}
        </>}
      </Panel>
    </Page>
  );
}
