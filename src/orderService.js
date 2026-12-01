import { randomUUID } from "node:crypto";
import { ConflictError, NotFoundError, PaymentError, ValidationError } from "./errors.js";
import { calculateOrderTotals } from "./pricing.js";

/**
 * Default deterministic payment gateway adapter (can be injected/mocked in tests).
 */
export class DefaultPaymentGateway {
  async charge({ orderId, amountCents, paymentToken }) {
    if (typeof paymentToken !== "string" || !paymentToken.trim()) {
      throw new ValidationError("paymentToken is required", "paymentToken");
    }
    if (paymentToken === "tok_decline") {
      throw new PaymentError("Card declined by issuer", false);
    }
    if (paymentToken === "tok_timeout") {
      throw new PaymentError("Payment gateway timeout", true);
    }
    return {
      transactionId: `tx_${orderId.slice(0, 8)}`,
      chargedCents: amountCents,
      status: "captured",
    };
  }

  async refund({ transactionId, amountCents }) {
    return {
      refundId: `rf_${transactionId.slice(3)}`,
      refundedCents: amountCents,
      status: "refunded",
    };
  }
}

/**
 * Coordinates inventory reservation, pricing calculation, payment capture, and order persistence.
 */
export class OrderService {
  constructor({ inventory, paymentGateway = new DefaultPaymentGateway(), clock = () => new Date() }) {
    if (!inventory) {
      throw new ValidationError("inventory dependency is required");
    }
    this.inventory = inventory;
    this.paymentGateway = paymentGateway;
    this.clock = clock;
    this._orders = new Map();
  }

  async createOrder({ customerId, items, promoCode = null, paymentToken = "tok_valid" }) {
    if (typeof customerId !== "string" || !customerId.trim()) {
      throw new ValidationError("customerId must be a non-empty string", "customerId");
    }

    const reservedItems = this.inventory.reserveItems(items);
    let totals;
    try {
      totals = calculateOrderTotals(reservedItems, { promoCode });
    } catch (err) {
      // Compensating rollback so invalid promo codes do not leak reserved stock.
      this.inventory.releaseItems(reservedItems);
      throw err;
    }

    const orderId = randomUUID();
    let payment;
    try {
      payment = await this.paymentGateway.charge({
        orderId,
        amountCents: totals.totalCents,
        paymentToken,
      });
    } catch (err) {
      this.inventory.releaseItems(reservedItems);
      throw err;
    }

    const order = {
      id: orderId,
      customerId: customerId.trim(),
      status: "CONFIRMED",
      items: reservedItems,
      promoCode: promoCode ? promoCode.trim().toUpperCase() : null,
      totals,
      payment,
      createdAt: this.clock().toISOString(),
      cancelledAt: null,
    };

    this._orders.set(orderId, order);
    return structuredClone(order);
  }

  getOrder(orderId) {
    if (typeof orderId !== "string" || !orderId.trim()) {
      throw new ValidationError("orderId must be a non-empty string", "orderId");
    }
    const order = this._orders.get(orderId.trim());
    if (!order) {
      throw new NotFoundError(`Order not found: ${orderId}`);
    }
    return structuredClone(order);
  }

  listOrders() {
    return Array.from(this._orders.values(), (order) => structuredClone(order));
  }

  async cancelOrder(orderId) {
    if (typeof orderId !== "string" || !orderId.trim()) {
      throw new ValidationError("orderId must be a non-empty string", "orderId");
    }
    const order = this._orders.get(orderId.trim());
    if (!order) {
      throw new NotFoundError(`Order not found: ${orderId}`);
    }
    if (order.status === "CANCELLED") {
      throw new ConflictError(`Order ${orderId} is already cancelled`);
    }

    await this.paymentGateway.refund({
      transactionId: order.payment.transactionId,
      amountCents: order.totals.totalCents,
    });

    this.inventory.releaseItems(order.items);
    order.status = "CANCELLED";
    order.cancelledAt = this.clock().toISOString();

    return structuredClone(order);
  }
}
