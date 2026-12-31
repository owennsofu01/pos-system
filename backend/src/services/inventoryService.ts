import { inventoryRepository } from "../repositories/inventoryRepository";
import { productRepository } from "../repositories/productRepository";
import { AppError } from "../utils/AppError";
import { pool } from "../config/db";
import { deliveryRepository } from "../repositories/deliveryRepository";
import { activityService, Actor } from "./activityService";
import { localDateTime } from "../utils/dates";
import { round2 } from "../utils/money";
import { Delivery, InventoryLogEntry, Product } from "../types/domain";
import { settingsRepository } from "../repositories/settingsRepository";

export const inventoryService = {
  async rows(): Promise<{ products: Product[]; lowStockThreshold: number }> {
    const [products, settings] = await Promise.all([productRepository.findAll(), settingsRepository.get()]);
    return { products, lowStockThreshold: settings.lowStockThreshold };
  },

  log: (limit = 20): Promise<InventoryLogEntry[]> => inventoryRepository.recent(limit),

  deliveries: (): Promise<Delivery[]> => deliveryRepository.recent(20),

  async adjust(by: Actor, productId: number, delta: number): Promise<void> {
    const product = await productRepository.findById(productId);
    if (!product) throw AppError.notFound("Product not found.");
    if (delta < 0 && product.qty === 0) return;
    await inventoryRepository.adjustSingle(productId, delta, product.name);
    await activityService.record(by, "stock", `Changed ${product.name} by ${delta > 0 ? "+" : "−"}${Math.abs(delta)}`);
  },

  // Each product's cost becomes the average of what was on the shelf and what
  // arrived, so profit reflects what the stock really cost.
  async receive(by: Actor, input: { supplier: string; reference: string; items: Array<{ productId: number; qty: number; unitCost: number }> }): Promise<Delivery> {
    if (new Set(input.items.map(i => i.productId)).size !== input.items.length) throw AppError.badRequest("Each product can only be listed once.");
    const money = await activityService.money();
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      const lines = [];
      for (const item of [...input.items].sort((a, b) => a.productId - b.productId)) {
        const product = await productRepository.lockTx(conn, item.productId);
        if (!product) throw AppError.badRequest("One of those products no longer exists.");
        const cost = (product.qty * product.cost + item.qty * item.unitCost) / (product.qty + item.qty);
        await productRepository.receiveTx(conn, item.productId, item.qty, cost);
        await inventoryRepository.logTx(conn, item.productId, product.name, item.qty, "delivery", (input.reference || input.supplier || "Delivery").slice(0, 80));
        lines.push({ ...item, productName: product.name });
      }
      const delivery = {
        receivedAt: localDateTime(new Date()), supplier: input.supplier, reference: input.reference, staffName: by.name,
        units: lines.reduce((a, l) => a + l.qty, 0), totalCost: round2(lines.reduce((a, l) => a + l.qty * l.unitCost, 0))
      };
      const id = await deliveryRepository.createTx(conn, delivery, lines);
      await activityService.record(by, "stock",
        `Received ${delivery.units} items costing ${money(delivery.totalCost)}${input.supplier ? ` from ${input.supplier}` : ""}: ${lines.map(l => `${l.qty} × ${l.productName}`).join(", ")}`, conn);
      await conn.commit();
      return { id, ...delivery };
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  }
};
