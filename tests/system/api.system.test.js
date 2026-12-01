import { afterEach, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../../src/server.js";

describe("System: End-to-End HTTP API Lifecycle", () => {
  let server;
  let baseUrl;

  beforeEach(async () => {
    const app = createApp();
    server = app.server;
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const address = server.address();
    baseUrl = `http://127.0.0.1:${address.port}`;
  });

  afterEach(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  it("serves health check and catalog endpoints with request tracing headers", async () => {
    const healthRes = await fetch(`${baseUrl}/health`, {
      headers: { "x-request-id": "req-health-1" },
    });
    assert.equal(healthRes.status, 200);
    assert.equal(healthRes.headers.get("x-request-id"), "req-health-1");
    assert.deepEqual(await healthRes.json(), { status: "ok", service: "orderflow-qa" });

    const productsRes = await fetch(`${baseUrl}/products?category=peripherals`);
    assert.equal(productsRes.status, 200);
    const body = await productsRes.json();
    assert.equal(body.count, 2);
    assert.ok(body.products.every((p) => p.category === "peripherals"));
  });

  it("persists orders across requests and updates inventory state", async () => {
    const createRes = await fetch(`${baseUrl}/orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customerId: "sys_user_1",
        items: [{ sku: "MN-4K27", quantity: 2 }],
        promoCode: "SAVE20",
        paymentToken: "tok_valid",
      }),
    });
    assert.equal(createRes.status, 201);
    const { order } = await createRes.json();
    assert.equal(order.status, "CONFIRMED");

    // Verify order retrieval over HTTP
    const getRes = await fetch(`${baseUrl}/orders/${order.id}`);
    assert.equal(getRes.status, 200);
    const fetched = await getRes.json();
    assert.equal(fetched.order.id, order.id);

    // Verify stock dropped from 10 to 8
    const prodRes = await fetch(`${baseUrl}/products/MN-4K27`);
    const prodBody = await prodRes.json();
    assert.equal(prodBody.product.stock, 8);
  });

  it("maps malformed JSON, missing routes, and oversized payloads to proper HTTP error codes", async () => {
    const badJson = await fetch(`${baseUrl}/orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{ invalid-json",
    });
    assert.equal(badJson.status, 400);
    const errBody = await badJson.json();
    assert.equal(errBody.type, "ValidationError");

    const notFound = await fetch(`${baseUrl}/unknown-route`);
    assert.equal(notFound.status, 404);

    // Oversized body (> 64 KB)
    const hugeBody = JSON.stringify({ customerId: "c1", padding: "x".repeat(70 * 1024) });
    const tooLarge = await fetch(`${baseUrl}/orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: hugeBody,
    });
    assert.equal(tooLarge.status, 413);
  });
});
