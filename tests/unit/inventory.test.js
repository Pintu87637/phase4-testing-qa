import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { InventoryStore } from "../../src/inventory.js";

describe("Unit: InventoryStore (isolated state & indexing)", () => {
  const seed = [
    { sku: "kb-mech", name: "Mechanical Keyboard", category: "Peripherals", unitPriceCents: 12000, stock: 10 },
    { sku: "ms-ergo", name: "Ergonomic Mouse", category: "Peripherals", unitPriceCents: 6500, stock: 5 },
    { sku: "mn-4k27", name: "27-inch 4K Monitor", category: "Displays", unitPriceCents: 35000, stock: 2 },
  ];

  it("normalizes SKUs and categories on insert and lookup", () => {
    const store = new InventoryStore(seed);
    const product = store.getProduct("kb-mech");

    assert.equal(product.sku, "KB-MECH");
    assert.equal(product.category, "peripherals");
    assert.equal(product.stock, 10);
  });

  it("returns defensive copies so external mutation cannot corrupt store state", () => {
    const store = new InventoryStore(seed);
    const copy = store.getProduct("KB-MECH");
    copy.stock = 9999;

    assert.equal(store.getProduct("KB-MECH").stock, 10);
  });

  it("filters products by category index", () => {
    const store = new InventoryStore(seed);
    assert.equal(store.listProducts("PERIPHERALS").length, 2);
    assert.equal(store.listProducts("displays").length, 1);
    assert.equal(store.listProducts("unknown").length, 0);
  });

  it("reserves and releases stock accurately, aggregating duplicate SKUs", () => {
    const store = new InventoryStore(seed);
    const reserved = store.reserveItems([
      { sku: "kb-mech", quantity: 2 },
      { sku: "KB-MECH", quantity: 3 },
      { sku: "ms-ergo", quantity: 1 },
    ]);

    assert.equal(reserved.length, 2);
    assert.equal(store.getProduct("KB-MECH").stock, 5);
    assert.equal(store.getProduct("MS-ERGO").stock, 4);

    store.releaseItems(reserved);
    assert.equal(store.getProduct("KB-MECH").stock, 10);
    assert.equal(store.getProduct("MS-ERGO").stock, 5);
  });
});
