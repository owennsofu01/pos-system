import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Customer } from "../types/domain";
import { customersService } from "../services/customers.service";
import { useSettings } from "../hooks/useSettings";
import { useLoad } from "../hooks/useLoad";
import { useCartStore } from "../store/cartStore";
import { toast } from "../store/toastStore";
import { formatMoney } from "../utils/money";
import { CustomerFormDialog } from "../components/customers/CustomerFormDialog";
import { Page } from "../components/ui/Page";
import { Panel } from "../components/ui/Panel";
import { SearchInput } from "../components/ui/Input";
import { Table } from "../components/ui/Table";
import { Tag } from "../components/ui/Tag";
import { Button } from "../components/ui/Button";
import { EmptyState, ErrorState, LoadingRows } from "../components/ui/States";

const tier = (points: number) => (points >= 1000 ? "Trade" : points >= 250 ? "Member" : "New");

export function CustomersPage() {
  const { settings } = useSettings();
  const navigate = useNavigate();
  const setCustomerId = useCartStore(s => s.setCustomerId);
  const { data, error, reload } = useLoad(customersService.list);
  const [adding, setAdding] = useState(false);
  const [query, setQuery] = useState("");
  const money = (n: number) => formatMoney(n, settings.currency);

  const q = query.trim().toLowerCase();
  const rows = data?.filter(c => !q || [c.name, c.phone, c.email].some(v => v?.toLowerCase().includes(q))) ?? [];

  function startSale(c: Customer) {
    setCustomerId(c.id);
    toast.success(`${c.name} added to the sale.`);
    navigate("/pos");
  }

  return (
    <Page title="Customers" actions={<>
      <SearchInput placeholder="Name, phone or email" value={query} onChange={e => setQuery(e.target.value)} className="flex-1 sm:flex-none sm:w-72" />
      <Button variant="primary" onClick={() => setAdding(true)}>Add customer</Button>
    </>}>
      <Panel>
        {!data ? (error ? <ErrorState message={error} onRetry={reload} /> : <LoadingRows />) : rows.length === 0 ? <EmptyState title={q ? "No matching customers" : "No customers yet"} /> : (
          <Table stack>
            <thead><tr><th>Customer</th><th>Contact</th><th className="!text-right">Visits</th><th className="!text-right">Spent</th><th className="!text-right md:max-xl:hidden">Average</th><th className="!text-right">Points</th><th className="md:max-xl:hidden">Tier</th><th><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>
              {rows.map(c => (
                <tr key={c.id}>
                  <td className="font-medium">{c.name}</td>
                  <td data-label="Contact" className="text-muted"><span className="min-w-0 break-words">{c.phone}<span className="block">{c.email}</span></span></td>
                  <td data-label="Visits" className="md:text-right">{c.visits}</td>
                  <td data-label="Spent" className="md:text-right">{money(c.spend)}</td>
                  <td data-label="Average" className="md:text-right text-muted md:max-xl:hidden">{money(c.visits ? c.spend / c.visits : 0)}</td>
                  <td data-label="Points" className="md:text-right font-medium">{c.points}</td>
                  <td data-label="Tier" className="md:max-xl:hidden"><Tag tone={c.points >= 1000 ? "accent" : "neutral"}>{tier(c.points)}</Tag></td>
                  <td className="row-actions text-right whitespace-nowrap"><Button variant="ghost" aria-label={`Start sale for ${c.name}`} onClick={() => startSale(c)}>Start sale</Button></td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Panel>
      <p className="text-sm text-muted">Customers earn {settings.pointsPerUnit} {settings.pointsPerUnit === 1 ? "point" : "points"} for every {formatMoney(1, settings.currency)} spent.</p>
      {adding && <CustomerFormDialog onClose={() => setAdding(false)} onSaved={c => { setAdding(false); toast.success(`${c.name} added.`); void reload(); }} />}
    </Page>
  );
}
