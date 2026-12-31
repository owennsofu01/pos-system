import { FormEvent, useState } from "react";
import { Product } from "../../types/domain";
import { inventoryService } from "../../services/inventory.service";
import { errorText } from "../../utils/errorText";
import { plural } from "../../utils/labels";
import { Dialog } from "../ui/Dialog";
import { Button } from "../ui/Button";
import { Field, Input, SearchInput } from "../ui/Input";
import { Icon } from "../ui/Icon";
import { Notice } from "../ui/Notice";

export interface DeliveryDraft { supplier: string; reference: string; lines: Array<{ productId: number; name: string; qty: string; cost: string }> }
export const EMPTY_DELIVERY: DeliveryDraft = { supplier: "", reference: "", lines: [] };

// The draft belongs to the page, so closing this by accident loses nothing.
export function ReceiveStockDialog({ products, draft, setDraft, money, onClose, onSaved }: {
  products: Product[]; draft: DeliveryDraft; setDraft: (d: DeliveryDraft) => void; money: (n: number) => string; onClose: () => void; onSaved: (units: number) => void;
}) {
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const q = query.trim().toLowerCase();
  const matches = q ? products.filter(p => !draft.lines.some(l => l.productId === p.id) && (p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q))).slice(0, 6) : [];
  const units = draft.lines.reduce((a, l) => a + (Number(l.qty) || 0), 0);
  const total = draft.lines.reduce((a, l) => a + (Number(l.qty) || 0) * (Number(l.cost) || 0), 0);

  function add(p: Product) {
    setDraft({ ...draft, lines: [...draft.lines, { productId: p.id, name: p.name, qty: "", cost: String(p.cost) }] });
    setQuery("");
  }
  const edit = (id: number, patch: { qty?: string; cost?: string }) => setDraft({ ...draft, lines: draft.lines.map(l => (l.productId === id ? { ...l, ...patch } : l)) });

  async function save(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await inventoryService.receive({
        supplier: draft.supplier.trim(), reference: draft.reference.trim(),
        items: draft.lines.map(l => ({ productId: l.productId, qty: Number(l.qty), unitCost: Number(l.cost) }))
      });
      onSaved(units);
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  }

  return (
    <Dialog title="Receive stock" onClose={() => !busy && onClose()} width={640}>
      <SearchInput data-autofocus placeholder="Find a product by name or SKU" value={query} onChange={e => setQuery(e.target.value)}
        onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); if (matches[0]) add(matches[0]); } }} />
      {q && (
        <ul className="mt-1 rounded-md border border-divider">
          {matches.length === 0 && <li className="px-3 py-3 text-sm text-muted">Nothing to add. New products are added on the Products page first.</li>}
          {matches.map(p => (
            <li key={p.id}><button type="button" onClick={() => add(p)} className="w-full min-h-11 px-3 py-2 flex justify-between gap-3 text-left text-sm hover:bg-bg">
              <span className="font-medium">{p.name}</span><span className="text-muted flex-none">{p.qty} in stock</span>
            </button></li>
          ))}
        </ul>
      )}
      <form onSubmit={save} className="mt-4">
        {draft.lines.length === 0 ? <p className="py-6 text-center text-sm text-muted border-y border-divider">Search for each product that arrived.</p> : (
          <ul className="border-b border-divider">
            {draft.lines.map(l => (
              <li key={l.productId} className="grid grid-cols-[1fr_1fr_44px] sm:grid-cols-[minmax(0,1fr)_100px_130px_44px] gap-x-3 gap-y-1 items-end py-3 border-t border-divider">
                <span className="col-span-3 sm:col-span-1 sm:self-center font-medium break-words">{l.name}</span>
                <Field label="Arrived"><Input autoFocus aria-label={`Arrived, ${l.name}`} type="number" inputMode="numeric" required min={1} step={1} value={l.qty} onChange={e => edit(l.productId, { qty: e.target.value })} /></Field>
                <Field label="Cost each"><Input aria-label={`Cost each, ${l.name}`} type="number" inputMode="decimal" required min={0} step="any" value={l.cost} onChange={e => edit(l.productId, { cost: e.target.value })} /></Field>
                <button type="button" aria-label={`Take ${l.name} off`} onClick={() => setDraft({ ...draft, lines: draft.lines.filter(x => x !== l) })} className="w-11 h-11 grid place-items-center rounded-md text-muted hover:bg-bg"><Icon name="close" /></button>
              </li>
            ))}
          </ul>
        )}
        <div className="grid sm:grid-cols-2 gap-4 mt-4">
          <Field label="Supplier (optional)"><Input maxLength={160} value={draft.supplier} onChange={e => setDraft({ ...draft, supplier: e.target.value })} /></Field>
          <Field label="Invoice number (optional)"><Input maxLength={80} value={draft.reference} onChange={e => setDraft({ ...draft, reference: e.target.value })} /></Field>
        </div>
        <p className="mt-3 text-[13px] text-muted">Each product’s cost becomes the average of what you had and what arrived.</p>
        {error && <Notice className="mt-3">{error}</Notice>}
        <div className="flex flex-wrap items-center justify-end gap-2 mt-5">
          {units > 0 && <span className="mr-auto text-sm">{plural(units, "item")}, <b>{money(total)}</b></span>}
          <Button onClick={onClose} disabled={busy}>Cancel</Button>
          <Button type="submit" variant="primary" loading={busy} disabled={draft.lines.length === 0}>Add to stock</Button>
        </div>
      </form>
    </Dialog>
  );
}
