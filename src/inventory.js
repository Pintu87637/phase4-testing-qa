import { ConflictError, NotFoundError, ValidationError } from "./errors.js";

/**
 * In-memory inventory store using O(1) Map indexing by SKU and category index
 * for predictable performance under high query load.
 */
export class InventoryStore {
  constructor(initialProducts = []) {
    this._bySku = new Map();
    this._byCategory = new Map();

    for (const product of initialProducts) {
      this.addProduct(product);
    }
  }

  addProduct(product) {
    if (!product || typeof product !== "object") {
      throw new ValidationError("Product must be an object", "product");
    }
    const { sku, name, unitPriceCents, stock, category = "general" } = product;

    if (typeof sku !== "string" || !sku.trim()) {
      throw new ValidationError("Product sku must be a non-empty string", "sku");
    }
    if (typeof name !== "string" || !name.trim()) {
      throw new ValidationError("Product name must be a non-empty string", "name");
    }
    if (!Number.isInteger(unitPriceCents) || unitPriceCents < 0) {
      throw new ValidationError("unitPriceCents must be a non-negative integer", "unitPriceCents");
    }
    if (!Number.isInteger(stock) || stock < 0) {
      throw new ValidationError("stock must be a non-negative integer", "stock");
    }

    const normalizedSku = sku.trim().toUpperCase();
    if (this._bySku.has(normalizedSku)) {
      throw new ConflictError(`Product SKU already exists: ${normalizedSku}`);
    }

    const record = {
      sku: normalizedSku,
      name: name.trim(),
      category: String(category).trim().toLowerCase(),
      unitPriceCents,
      stock,
    };

    this._bySku.set(normalizedSku, record);
    if (!this._byCategory.has(record.category)) {
      this._byCategory.set(record.category, new Set());
    }
    this._byCategory.get(record.category).add(normalizedSku);

    return { ...record };
  }

  getProduct(sku) {
    if (typeof sku !== "string" || !sku.trim()) {
      throw new ValidationError("sku must be a non-empty string", "sku");
    }
    const record = this._bySku.get(sku.trim().toUpperCase());
    if (!record) {
      throw new NotFoundError(`Product not found: ${sku}`);
    }
    return { ...record };
  }

  listProducts(category = null) {
    if (!category) {
      return Array.from(this._bySku.values(), (p) => ({ ...p }));
    }
    const skus = this._byCategory.get(String(category).trim().toLowerCase());
    if (!skus) return [];
    return Array.from(skus, (sku) => ({ ...this._bySku.get(sku) }));
  }

  /**
   * Atomically reserve stock for all requested items (all-or-nothing).
   * Prevents partial inventory leaks when one line item is out of stock.
   */
  reserveItems(requestedItems) {
    if (!Array.isArray(requestedItems) || requestedItems.length === 0) {
      throw new ValidationError("requestedItems must be a non-empty array", "items");
    }

    // Aggregate quantities per SKU first so duplicate lines in one order are checked together.
    const aggregated = new Map();
    for (const item of requestedItems) {
      if (!item || typeof item.sku !== "string" || !item.sku.trim()) {
        throw new ValidationError("Each item must include a valid sku", "items");
      }
      if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
        throw new ValidationError("Each item quantity must be a positive integer", "quantity");
      }
      const sku = item.sku.trim().toUpperCase();
      aggregated.set(sku, (aggregated.get(sku) || 0) + item.quantity);
    }

    // Phase 1: Validate existence and sufficient stock before mutating any record.
    const resolved = [];
    for (const [sku, totalQty] of aggregated.entries()) {
      const record = this._bySku.get(sku);
      if (!record) {
        throw new NotFoundError(`Product not found: ${sku}`);
      }
      if (record.stock < totalQty) {
        throw new ConflictError(
          `Insufficient stock for ${sku}: requested ${totalQty}, available ${record.stock}`
        );
      }
      resolved.push({ record, totalQty });
    }

    // Phase 2: Commit stock deductions.
    for (const { record, totalQty } of resolved) {
      record.stock -= totalQty;
    }

    return Array.from(aggregated.entries(), ([sku, quantity]) => {
      const record = this._bySku.get(sku);
      return {
        sku,
        name: record.name,
        unitPriceCents: record.unitPriceCents,
        quantity,
      };
    });
  }

  /**
   * Release previously reserved stock (e.g., on payment failure or order cancellation).
   */
  releaseItems(items) {
    if (!Array.isArray(items)) {
      throw new ValidationError("items must be an array", "items");
    }
    for (const item of items) {
      if (!item || typeof item.sku !== "string" || !Number.isInteger(item.quantity) || item.quantity <= 0) {
        throw new ValidationError("Invalid item to release", "items");
      }
      const record = this._bySku.get(item.sku.trim().toUpperCase());
      if (record) {
        record.stock += item.quantity;
      }
    }
  }
}
