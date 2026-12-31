import { productRepository } from "../repositories/productRepository";
import { activityService, Actor } from "./activityService";
import { AppError } from "../utils/AppError";
import { Product } from "../types/domain";

export const productService = {
  list: (): Promise<Product[]> => productRepository.findAll(),

  async create(by: Actor, data: Omit<Product, "id">): Promise<Product> {
    if (!data.name.trim()) throw AppError.badRequest("A product needs a name.", "name");
    if (data.price < 0 || data.cost < 0) throw AppError.badRequest("Price and cost cannot be negative.", "price");
    const product = await productRepository.create(data);
    await activityService.record(by, "product", `Added ${product.name} at ${(await activityService.money())(product.price)}, ${product.qty} in stock`);
    return product;
  },

  async update(by: Actor, id: number, data: Omit<Product, "id">): Promise<Product> {
    const existing = await productRepository.findById(id);
    if (!existing) throw AppError.notFound("Product not found.");
    if (!data.name.trim()) throw AppError.badRequest("A product needs a name.", "name");
    if (data.price < 0 || data.cost < 0) throw AppError.badRequest("Price and cost cannot be negative.", "price");
    await productRepository.update(id, data);

    const money = await activityService.money();
    const changes = [
      data.name !== existing.name && `name to ${data.name}`,
      data.price !== existing.price && `price from ${money(existing.price)} to ${money(data.price)}`,
      data.cost !== existing.cost && `cost from ${money(existing.cost)} to ${money(data.cost)}`,
      data.qty !== existing.qty && `stock from ${existing.qty} to ${data.qty}`,
      data.sku !== existing.sku && `SKU to ${data.sku}`,
      data.category !== existing.category && `category to ${data.category}`
    ].filter(Boolean);
    if (changes.length) await activityService.record(by, "product", `Changed ${existing.name}: ${changes.join(", ")}`);
    return { id, ...data };
  },

  async remove(by: Actor, id: number): Promise<void> {
    const product = await productRepository.findById(id);
    if (!product) return;
    await productRepository.remove(id);
    await activityService.record(by, "product", `Deleted ${product.name}, which had ${product.qty} in stock`);
  }
};
