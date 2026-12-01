import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  calculateLineTotalCents,
  calculateOrderTotals,
  calculatePromoDiscountCents,
  getTieredDiscountPercent,
  roundCents,
} from "../../src/pricing.js";

describe("Unit: Pricing Engine (isolated component verification)", () => {
  it("rounds floating-point cent values accurately", () => {
    assert.equal(roundCents(199.4), 199);
    assert.equal(roundCents(199.5), 200);
    assert.equal(roundCents(0), 0);
  });

  it("calculates line item totals cleanly", () => {
    assert.equal(calculateLineTotalCents(2500, 3), 7500);
    assert.equal(calculateLineTotalCents(0, 1), 0);
  });

  it("assigns tiered discount brackets at exact boundaries", () => {
    assert.equal(getTieredDiscountPercent(0), 0);
    assert.equal(getTieredDiscountPercent(9999), 0);
    assert.equal(getTieredDiscountPercent(10000), 5);
    assert.equal(getTieredDiscountPercent(19999), 5);
    assert.equal(getTieredDiscountPercent(20000), 10);
  });

  it("applies percentage and fixed promo codes case-insensitively", () => {
    assert.equal(calculatePromoDiscountCents(5000, "welcome10"), 500);
    assert.equal(calculatePromoDiscountCents(5000, "  SAVE20  "), 1000);
    assert.equal(calculatePromoDiscountCents(3000, "flat500"), 500);
    assert.equal(calculatePromoDiscountCents(3000, null), 0);
    assert.equal(calculatePromoDiscountCents(3000, ""), 0);
  });

  it("computes complete order totals without floating-point drift", () => {
    const totals = calculateOrderTotals(
      [
        { unitPriceCents: 12000, quantity: 1 },
        { unitPriceCents: 4500, quantity: 2 },
      ],
      { promoCode: "WELCOME10", taxRate: 0.08 }
    );

    // Subtotal = 21000 -> 10% tier = 2100 -> afterTier = 18900
    // WELCOME10 = 10% of 18900 = 1890 -> taxable = 17010
    // Tax = round(17010 * 0.08) = 1361 -> total = 18371
    assert.deepEqual(totals, {
      subtotalCents: 21000,
      tieredDiscountCents: 2100,
      promoDiscountCents: 1890,
      discountCents: 3990,
      taxCents: 1361,
      totalCents: 18371,
    });
  });

  it("supports custom zero tax rate for tax-exempt orders", () => {
    const totals = calculateOrderTotals([{ unitPriceCents: 5000, quantity: 1 }], { taxRate: 0 });
    assert.equal(totals.taxCents, 0);
    assert.equal(totals.totalCents, 5000);
  });
});
