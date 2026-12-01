import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { performance } from "node:perf_hooks";
import { InventoryStore } from "../../src/inventory.js";
import { OrderService } from "../../src/orderService.js";

describe("Performance: Indexing & Order Throughput Benchmarks", () => {
  it("performs 10,000 indexed SKU lookups across a 5,000-item catalog within SLA (< 100ms)", () => {
    const products = Array.from({ length: 5000 }, (_, i) => ({
      sku: `SKU-${i}`,
      name: `Product ${i}`,
      category: `cat-${i % 20}`,
      unitPriceCents: 1000 + i,
      stock: 1000,
    }));

    const store = new InventoryStore(products);

    const start = performance.now();
    for (let i = 0; i < 10000; i++) {
      const target = store.getProduct(`SKU-${i % 5000}`);
      assert.equal(target.sku, `SKU-${i % 5000}`);
    }
    const elapsedMs = performance.now() - start;

    assert.ok(elapsedMs < 100, `Expected < 100ms for 10k O(1) lookups, got ${elapsedMs.toFixed(2)}ms`);
  });

  it("processes 1,000 end-to-end service orders within SLA (< 500ms)", async () => {
    const store = new InventoryStore([
      { sku: "FAST-ITEM", name: "Benchmark Item", unitPriceCents: 2500, stock: 10000 },
    ]);
    const service = new OrderService({ inventory: store });

    const start = performance.now();
    for (let i = 0; i < 1000; i++) {
      await service.createOrder({
        customerId: `cust_${i}`,
        items: [{ sku: "FAST-ITEM", quantity: 1 }],
        promoCode: i % 2 === 0 ? "WELCOME10" : null,
      });
    }
    const elapsedMs = performance.now() - start;

    assert.equal(store.getProduct("FAST-ITEM").stock, 9000);
    assert.ok(elapsedMs < 500, `Expected < 500ms for 1,000 orders, got ${elapsedMs.toFixed(2)}ms`);
  });
});
