import { ValidationError } from "./errors.js";

const PROMO_CODES = Object.freeze({
  WELCOME10: { type: "percent", value: 10 },
  SAVE20: { type: "percent", value: 20, minSubtotalCents: 5000 },
  FLAT500: { type: "fixed", valueCents: 500, minSubtotalCents: 2000 },
});

const DEFAULT_TAX_RATE = 0.08;

/**
 * Round a floating-point number safely to integer cents.
 */
export function roundCents(amount) {
  if (!Number.isFinite(amount)) {
    throw new ValidationError("Amount must be a finite number", "amount");
  }
  return Math.round(amount);
}

/**
 * Validate and calculate line item total in cents.
 */
export function calculateLineTotalCents(unitPriceCents, quantity) {
  if (!Number.isInteger(unitPriceCents) || unitPriceCents < 0) {
    throw new ValidationError("unitPriceCents must be a non-negative integer", "unitPriceCents");
  }
  if (!Number.isInteger(quantity) || quantity <= 0 || quantity > 1000) {
    throw new ValidationError("quantity must be an integer between 1 and 1000", "quantity");
  }
  return unitPriceCents * quantity;
}

/**
 * Compute tiered bulk discount percentage based on subtotal.
 * - >= $200 (20000 cents): 10%
 * - >= $100 (10000 cents): 5%
 * - otherwise: 0%
 */
export function getTieredDiscountPercent(subtotalCents) {
  if (!Number.isInteger(subtotalCents) || subtotalCents < 0) {
    throw new ValidationError("subtotalCents must be a non-negative integer", "subtotalCents");
  }
  if (subtotalCents >= 20000) return 10;
  if (subtotalCents >= 10000) return 5;
  return 0;
}

/**
 * Apply an optional promo code on top of subtotal.
 */
export function calculatePromoDiscountCents(subtotalCents, promoCode) {
  if (promoCode === undefined || promoCode === null || promoCode === "") {
    return 0;
  }
  if (typeof promoCode !== "string") {
    throw new ValidationError("promoCode must be a string", "promoCode");
  }

  const normalized = promoCode.trim().toUpperCase();
  const rule = PROMO_CODES[normalized];
  if (!rule) {
    throw new ValidationError(`Unknown promo code: ${normalized}`, "promoCode");
  }

  if (rule.minSubtotalCents && subtotalCents < rule.minSubtotalCents) {
    throw new ValidationError(
      `Promo code ${normalized} requires minimum subtotal of ${rule.minSubtotalCents} cents`,
      "promoCode"
    );
  }

  if (rule.type === "percent") {
    return roundCents((subtotalCents * rule.value) / 100);
  }
  return Math.min(subtotalCents, rule.valueCents);
}

/**
 * Calculate full order price breakdown in integer cents (avoids IEEE-754 drift).
 */
export function calculateOrderTotals(items, options = {}) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new ValidationError("Order must contain at least one item", "items");
  }

  const taxRate = options.taxRate ?? DEFAULT_TAX_RATE;
  if (typeof taxRate !== "number" || !Number.isFinite(taxRate) || taxRate < 0 || taxRate > 0.5) {
    throw new ValidationError("taxRate must be between 0 and 0.5", "taxRate");
  }

  let subtotalCents = 0;
  for (const item of items) {
    if (!item || typeof item !== "object") {
      throw new ValidationError("Each order item must be an object", "items");
    }
    subtotalCents += calculateLineTotalCents(item.unitPriceCents, item.quantity);
  }

  const tieredPercent = getTieredDiscountPercent(subtotalCents);
  const tieredDiscountCents = roundCents((subtotalCents * tieredPercent) / 100);
  const afterTierCents = subtotalCents - tieredDiscountCents;

  const promoDiscountCents = calculatePromoDiscountCents(afterTierCents, options.promoCode);
  const discountCents = tieredDiscountCents + promoDiscountCents;
  const taxableCents = Math.max(0, subtotalCents - discountCents);
  const taxCents = roundCents(taxableCents * taxRate);
  const totalCents = taxableCents + taxCents;

  return {
    subtotalCents,
    tieredDiscountCents,
    promoDiscountCents,
    discountCents,
    taxCents,
    totalCents,
  };
}
