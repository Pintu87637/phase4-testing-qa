import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { ConflictError, NotFoundError, PaymentError, ValidationError } from "../../src/errors.js";
import { InventoryStore } from "../../src/inventory.js";
import { OrderService } from "../../src/orderService.js";
import {
  calculateLineTotalCents,
  calculateOrderTotals,
  calculatePromoDiscountCents,
  getTieredDiscountPercent,
  roundCents,
} from "../../src/pricing.js";

describe("Edge Cases & Error Handling", () => {
  it("rejects non-finite, negative, float, and out-of-range pricing inputs", () => {
    assert.throws(() => roundCents(NaN), ValidationError);
    assert.throws(() => roundCents(Infinity), ValidationError);
    assert.throws(() => calculateLineTotalCents(-1, 1), ValidationError);
    assert.throws(() => calculateLineTotalCents(19.99, 1), ValidationError);
    assert.throws(() => calculateLineTotalCents(100, 0), ValidationError);
    assert.throws(() => calculateLineTotalCents(100, 1001), ValidationError);
    assert.throws(() => getTieredDiscountPercent(-5), ValidationError);
    assert.throws(() => calculateOrderTotals([]), ValidationError);
    assert.throws(() => calculateOrderTotals(null), ValidationError);
    assert.throws(() => calculateOrderTotals([null]), ValidationError);
    assert.throws(() => calculateOrderTotals([{ unitPriceCents: 100, quantity: 1 }], { taxRate: 0.9 }), ValidationError);
  });

  it("rejects invalid promo codes and unmet minimum spend thresholds", () => {
    assert.throws(() => calculatePromoDiscountCents(5000, 12345), ValidationError);
    assert.throws(() => calculatePromoDiscountCents(5000, "EXPIRED99"), ValidationError);
    assert.throws(() => calculatePromoDiscountCents(4999, "SAVE20"), ValidationError);
    assert.throws(() => calculatePromoDiscountCents(1999, "FLAT500"), ValidationError);
  });

  it("prevents partial stock reservation when a second item lacks sufficient stock", () => {
    const store = new InventoryStore([
      { sku: "A", name: "Item A", unitPriceCents: 1000, stock: 5 },
      { sku: "B", name: "Item B", unitPriceCents: 1000, stock: 1 },
    ]);

    assert.throws(
      () =>
        store.reserveItems([
          { sku: "A", quantity: 3 },
          { sku: "B", quantity: 2 },
        ]),
      ConflictError
    );

    // Atomic guarantee: Item A stock must remain untouched at 5
    assert.equal(store.getProduct("A").stock, 5);
    assert.equal(store.getProduct("B").stock, 1);
  });

  it("catches duplicate SKUs aggregated beyond stock in a single order", () => {
    const store = new InventoryStore([{ sku: "A", name: "Item A", unitPriceCents: 1000, stock: 3 }]);

    assert.throws(
      () =>
        store.reserveItems([
          { sku: "A", quantity: 2 },
          { sku: "a", quantity: 2 },
        ]),
      ConflictError
    );
    assert.equal(store.getProduct("A").stock, 3);
  });

  it("rejects missing products, duplicate SKU registration, and invalid order IDs", async () => {
    const store = new InventoryStore([{ sku: "A", name: "Item A", unitPriceCents: 1000, stock: 3 }]);
    assert.throws(() => store.addProduct({ sku: "a", name: "Dup", unitPriceCents: 100, stock: 1 }), ConflictError);
    assert.throws(() => store.getProduct("MISSING"), NotFoundError);
    assert.throws(() => store.getProduct("   "), ValidationError);

    const service = new OrderService({ inventory: store });
    assert.throws(() => service.getOrder("non-existent-id"), NotFoundError);
    await assert.rejects(() => service.cancelOrder("non-existent-id"), NotFoundError);
    await assert.rejects(
      () => service.createOrder({ customerId: "", items: [{ sku: "A", quantity: 1 }] }),
      ValidationError
    );
  });

  it("handles payment gateway timeout and card decline without losing inventory", async () => {
    const store = new InventoryStore([{ sku: "A", name: "Item A", unitPriceCents: 1000, stock: 3 }]);
    const service = new OrderService({ inventory: store });

    await assert.rejects(
      () => service.createOrder({ customerId: "cust_1", items: [{ sku: "A", quantity: 2 }], paymentToken: "tok_decline" }),
      (err) => err instanceof PaymentError && err.retryable === false
    );
    assert.equal(store.getProduct("A").stock, 3);

    await assert.rejects(
      () => service.createOrder({ customerId: "cust_1", items: [{ sku: "A", quantity: 2 }], paymentToken: "tok_timeout" }),
      (err) => err instanceof PaymentError && err.retryable === true
    );
    assert.equal(store.getProduct("A").stock, 3);
  });

  it("prevents double-cancellation of an already cancelled order", async () => {
    const store = new InventoryStore([{ sku: "A", name: "Item A", unitPriceCents: 1000, stock: 5 }]);
    const service = new OrderService({ inventory: store });

    const order = await service.createOrder({
      customerId: "cust_1",
      items: [{ sku: "A", quantity: 2 }],
    });
    assert.equal(store.getProduct("A").stock, 3);

    await service.cancelOrder(order.id);
    assert.equal(store.getProduct("A").stock, 5);

    await assert.rejects(() => service.cancelOrder(order.id), ConflictError);
    // Stock must not be double-restocked on second cancel attempt
    assert.equal(store.getProduct("A").stock, 5);
  });
});
