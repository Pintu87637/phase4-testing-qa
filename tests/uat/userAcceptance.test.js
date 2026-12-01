import { afterEach, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../../src/server.js";

describe("UAT: Real-World Customer & Operations Scenarios", () => {
  let server;
  let baseUrl;

  beforeEach(async () => {
    const app = createApp();
    server = app.server;
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}`;
  });

  afterEach(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  it("Scenario 1: Customer browses catalog, applies promo code, checks receipt, cancels, and next customer buys restocked item", async () => {
    // GIVEN: A customer views available 4K monitors (10 in stock)
    const catalogRes = await fetch(`${baseUrl}/products/MN-4K27`);
    const { product } = await catalogRes.json();
    assert.equal(product.stock, 10);

    // WHEN: Customer A buys all 10 monitors with a bulk order + WELCOME10 promo
    const orderARes = await fetch(`${baseUrl}/orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customerId: "enterprise_buyer_A",
        items: [{ sku: "MN-4K27", quantity: 10 }],
        promoCode: "WELCOME10",
        paymentToken: "tok_corp_card",
      }),
    });
    assert.equal(orderARes.status, 201);
    const { order: orderA } = await orderARes.json();
    assert.ok(orderA.totals.discountCents > 0);

    // THEN: Customer B cannot buy the sold-out monitor (409 Conflict)
    const orderBRejected = await fetch(`${baseUrl}/orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customerId: "buyer_B",
        items: [{ sku: "MN-4K27", quantity: 1 }],
      }),
    });
    assert.equal(orderBRejected.status, 409);

    // WHEN: Customer A cancels their order
    const cancelRes = await fetch(`${baseUrl}/orders/${orderA.id}/cancel`, { method: "POST" });
    assert.equal(cancelRes.status, 200);
    const { order: cancelledOrder } = await cancelRes.json();
    assert.equal(cancelledOrder.status, "CANCELLED");

    // THEN: Inventory is restocked and Customer B can now successfully purchase 1 monitor
    const orderBSuccess = await fetch(`${baseUrl}/orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customerId: "buyer_B",
        items: [{ sku: "MN-4K27", quantity: 1 }],
      }),
    });
    assert.equal(orderBSuccess.status, 201);

    const remainingRes = await fetch(`${baseUrl}/products/MN-4K27`);
    const { product: afterProduct } = await remainingRes.json();
    assert.equal(afterProduct.stock, 9);
  });

  it("Scenario 2: Customer retries safely after a transient payment decline without losing cart stock", async () => {
    // WHEN: First attempt fails due to declined card
    const declinedRes = await fetch(`${baseUrl}/orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customerId: "retail_buyer",
        items: [{ sku: "KB-MECH", quantity: 5 }],
        paymentToken: "tok_decline",
      }),
    });
    assert.equal(declinedRes.status, 502);

    // THEN: Retry with a valid card succeeds and stock reflects only 1 purchase (25 - 5 = 20)
    const retryRes = await fetch(`${baseUrl}/orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customerId: "retail_buyer",
        items: [{ sku: "KB-MECH", quantity: 5 }],
        paymentToken: "tok_valid",
      }),
    });
    assert.equal(retryRes.status, 201);

    const prodRes = await fetch(`${baseUrl}/products/KB-MECH`);
    const { product } = await prodRes.json();
    assert.equal(product.stock, 20);
  });
});
