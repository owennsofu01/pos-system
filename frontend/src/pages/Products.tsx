import { useState } from "react";
import { Product } from "../types/domain";
import { productsService } from "../services/products.service";
import { useSettings } from "../hooks/useSettings";
import { useLoad } from "../hooks/useLoad";
import { refreshStock } from "../store/stockStore";
import { toast } from "../store/toastStore";
import { formatMoney } from "../utils/money";
import { SearchInput } from "../components/ui/Input";
import { Button } from "../components/ui/Button";
import { Page } from "../components/ui/Page";
import { Panel } from "../components/ui/Panel";
import { Table } from "../components/ui/Table";
import { Tag } from "../components/ui/Tag";
import { EmptyState, ErrorState, LoadingRows } from "../components/ui/States";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { ProductFormDialog, ProductFormValue } from "../components/products/ProductFormDialog";

const EMPTY: ProductFormValue = { id: null, name: "", sku: "", category: "", price: "", cost: "", qty: "" };
const toForm = (p: Product): ProductFormValue => ({ ...p, price: String(p.price), cost: String(p.cost), qty: String(p.qty) });

export function ProductsPage() {
  const { settings } = useSettings();
  const { data: products, error, reload } = useLoad(productsService.list);
  const [query, setQuery] = useState("");
  const [form, setForm] = useState<ProductFormValue | null>(null);
  const [deleting, setDeleting] = useState<Product | null>(null);
  const money = (n: number) => formatMoney(n, settings.currency);

  const q = query.trim().toLowerCase();
  const rows = products?.filter(p => !q || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q)) ?? [];

  return (
    <Page title="Products" actions={
      <>
        <SearchInput placeholder="Search products" value={query} onChange={e => setQuery(e.target.value)} className="order-last sm:order-none w-full sm:w-64" />
        <Button variant="primary" onClick={() => setForm(EMPTY)}>Add product</Button>
      </>
    }>
      <Panel>
        {!products ? (error ? <ErrorState message={error} onRetry={reload} /> : <LoadingRows />) : rows.length === 0 ? (
          <EmptyState title={q ? "No matching products" : "No products yet"}>{q ? "Try another name or SKU." : "Add your first product to start selling."}</EmptyState>
        ) : (
          <Table stack>
            <thead><tr><th>Name</th><th>SKU</th><th>Category</th><th className="!text-right">Cost</th><th className="!text-right">Price</th><th className="!text-right md:max-lg:hidden">Margin</th><th className="!text-right">Stock</th><th><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>
              {rows.map(p => (
                <tr key={p.id}>
                  <td className="font-medium">{p.name}</td>
                  <td data-label="SKU" className="text-muted">{p.sku}</td>
                  <td data-label="Category">{p.category}</td>
                  <td data-label="Cost" className="md:text-right text-muted">{money(p.cost)}</td>
                  <td data-label="Price" className="md:text-right font-medium">{money(p.price)}</td>
                  <td data-label="Margin" className="md:text-right md:max-lg:hidden">{p.price ? `${Math.round(((p.price - p.cost) / p.price) * 100)}%` : "–"}</td>
                  <td data-label="Stock" className="md:text-right">{p.qty === 0 ? <Tag tone="danger">Out</Tag> : p.qty <= settings.lowStockThreshold ? <Tag tone="warn">{p.qty} left</Tag> : p.qty}</td>
                  <td className="row-actions text-right whitespace-nowrap">
                    <Button variant="ghost" aria-label={`Edit ${p.name}`} onClick={() => setForm(toForm(p))}>Edit</Button>
                    <Button variant="ghost" aria-label={`Delete ${p.name}`} className="!text-danger" onClick={() => setDeleting(p)}>Delete</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Panel>

      {form && <ProductFormDialog initial={form} onClose={() => setForm(null)} onSaved={name => { toast.success(form.id ? `${name} updated.` : `${name} added.`); setForm(null); reload(); refreshStock(); }} />}
      {deleting && (
        <ConfirmDialog title={`Delete ${deleting.name}?`} body="It will be removed from the catalog. This can’t be undone." confirmLabel="Delete product"
          run={async () => { await productsService.remove(deleting.id); toast.success(`${deleting.name} deleted.`); reload(); refreshStock(); }} onClose={() => setDeleting(null)} />
      )}
    </Page>
  );
}
