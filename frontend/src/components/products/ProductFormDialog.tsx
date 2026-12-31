import { ChangeEvent, FormEvent, useState } from "react";
import { Product } from "../../types/domain";
import { productsService } from "../../services/products.service";
import { errorText } from "../../utils/errorText";
import { Dialog } from "../ui/Dialog";
import { Field, Input } from "../ui/Input";
import { Button } from "../ui/Button";
import { Notice } from "../ui/Notice";

export interface ProductFormValue {
  id: number | null; name: string; sku: string; category: string; price: string; cost: string; qty: string;
}

export function ProductFormDialog({ initial, onClose, onSaved }: { initial: ProductFormValue; onClose: () => void; onSaved: (name: string) => void }) {
  const [form, setForm] = useState(initial);
  const [nameError, setNameError] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const set = (k: keyof ProductFormValue) => (e: ChangeEvent<HTMLInputElement>) => setForm(f => ({ ...f, [k]: e.target.value }));

  async function save(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!form.name.trim()) { setNameError("Enter a product name."); return; }
    setNameError("");
    const payload: Omit<Product, "id"> = {
      name: form.name.trim(), sku: form.sku || "NEW-000", category: form.category || "Uncategorised",
      price: Number(form.price) || 0, cost: Number(form.cost) || 0, qty: Number(form.qty) || 0
    };
    setBusy(true);
    try {
      if (form.id) await productsService.update(form.id, payload);
      else await productsService.create(payload);
      onSaved(payload.name);
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  }

  return (
    <Dialog title={form.id ? "Edit product" : "Add product"} onClose={onClose} width={480}>
      <form onSubmit={save} className="grid grid-cols-2 gap-4">
        <Field label="Name" className="col-span-2" error={nameError}><Input data-autofocus aria-invalid={!!nameError} value={form.name} onChange={set("name")} /></Field>
        <Field label="SKU"><Input value={form.sku} onChange={set("sku")} /></Field>
        <Field label="Category"><Input value={form.category} onChange={set("category")} /></Field>
        <Field label="Cost"><Input type="number" inputMode="decimal" min={0} step="any" value={form.cost} onChange={set("cost")} /></Field>
        <Field label="Price"><Input type="number" inputMode="decimal" min={0} step={0.01} value={form.price} onChange={set("price")} /></Field>
        <Field label="In stock"><Input type="number" inputMode="numeric" min={0} value={form.qty} onChange={set("qty")} /></Field>
        {error && <Notice className="col-span-2">{error}</Notice>}
        <div className="col-span-2 flex justify-end gap-2">
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" loading={busy}>Save product</Button>
        </div>
      </form>
    </Dialog>
  );
}
