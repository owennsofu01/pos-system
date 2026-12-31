import { api, unwrap } from "./api";
import { Delivery, InventoryLogEntry, Product } from "../types/domain";

export const inventoryService = {
  rows: () => unwrap<{ products: Product[]; lowStockThreshold: number }>(api.get("/inventory")),
  log: () => unwrap<InventoryLogEntry[]>(api.get("/inventory/log")),
  deliveries: () => unwrap<Delivery[]>(api.get("/inventory/deliveries")),
  receive: (input: { supplier: string; reference: string; items: Array<{ productId: number; qty: number; unitCost: number }> }) => unwrap<Delivery>(api.post("/inventory/deliveries", input)),
  adjust: (id: number, delta: number) => unwrap<null>(api.post(`/inventory/${id}/adjust`, { delta }))
};
