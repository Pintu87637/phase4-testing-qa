import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { PaymentError, ValidationError } from "../../src/errors.js";
import { InventoryStore } from "../../src/inventory.js";
import { OrderService } from "../../src/orderService.js";

describe("Integration: OrderService <-> InventoryStore <-> Pricing <-> PaymentGateway", () => {
  const createFixture = (gatewayOverride = null) => {
    const inventory = new InventoryStore([
      { sku: "KB-MECH", name: "Mechanical Keyboard", category: "peripherals", unitPriceCents: 12000, stock: 10 },
      { sku: "USB-HUB", name: "USB-C Hub", category: "accessories", unitPriceCents: 4500, stock: 20 },
    ]);

    const spyCalls = [];
    const paymentGateway = gatewayOverride || {
      async charge(payload) {
        spyCalls.push({ op: "charge", ...payload });
        return { transactionId: "tx_stub_001", chargedCents: payload.amountCents, status: "captured" };
      },
      async refund(payload) {
        spyCalls.push({ op: "refund", ...payload });
        return { refundId: "rf_stub_001", refundedCents: payload.amountCents, status: "refunded" };
      },
    };

    const fixedDate = new Date("2026-12-01T10:00:00.000Z");
    const service = new OrderService({
      inventory,
      paymentGateway,
      clock: () => fixedDate,
    });

    return { inventory, service, spyCalls };
  };

  it("coordinates inventory deduction, pricing calculation, and payment capture", async () => {
    const { inventory, service, spyCalls } = createFixture();

    const order = await service.createOrder({
      customerId: "cust_42",
      items: [
        { sku: "KB-MECH", quantity: 1 },
        { sku: "USB-HUB", quantity: 2 },
      ],
      promoCode: "WELCOME10",
      paymentToken: "tok_visa_4242",
    });

    assert.equal(order.status, "CONFIRMED");
    assert.equal(order.createdAt, "2026-12-01T10:00:00.000Z");
    assert.equal(order.totals.totalCents, 18371);
    assert.equal(inventory.getProduct("KB-MECH").stock, 9);
    assert.equal(inventory.getProduct("USB-HUB").stock, 18);

    // Verify exact contract passed across module boundary to payment gateway
    assert.equal(spyCalls.length, 1);
    assert.equal(spyCalls[0].op, "charge");
    assert.equal(spyCalls[0].amountCents, 18371);
    assert.equal(spyCalls[0].paymentToken, "tok_visa_4242");
  });

  it("rolls back reserved inventory if promo validation fails after reservation", async () => {
    const { inventory, service, spyCalls } = createFixture();

    await assert.rejects(
      () =>
        service.createOrder({
          customerId: "cust_42",
          items: [{ sku: "KB-MECH", quantity: 3 }],
          promoCode: "INVALID_CODE",
        }),
      ValidationError
    );

    assert.equal(inventory.getProduct("KB-MECH").stock, 10);
    assert.equal(spyCalls.length, 0);
    assert.equal(service.listOrders().length, 0);
  });

  it("rolls back reserved inventory when an injected payment gateway throws", async () => {
    const failingGateway = {
      async charge() {
        throw new PaymentError("Simulated gateway 503", true);
      },
      async refund() {
        throw new Error("Should not refund uncaptured charge");
      },
    };
    const { inventory, service } = createFixture(failingGateway);

    await assert.rejects(
      () =>
        service.createOrder({
          customerId: "cust_99",
          items: [{ sku: "USB-HUB", quantity: 5 }],
        }),
      PaymentError
    );

    assert.equal(inventory.getProduct("USB-HUB").stock, 20);
    assert.equal(service.listOrders().length, 0);
  });

  it("refunds exact captured amount and restores stock on cancellation", async () => {
    const { inventory, service, spyCalls } = createFixture();

    const order = await service.createOrder({
      customerId: "cust_42",
      items: [{ sku: "KB-MECH", quantity: 2 }],
    });

    const cancelled = await service.cancelOrder(order.id);
    assert.equal(cancelled.status, "CANCELLED");
    assert.equal(inventory.getProduct("KB-MECH").stock, 10);
    assert.equal(spyCalls.length, 2);
    assert.equal(spyCalls[1].op, "refund");
    assert.equal(spyCalls[1].amountCents, order.totals.totalCents);
  });
});
