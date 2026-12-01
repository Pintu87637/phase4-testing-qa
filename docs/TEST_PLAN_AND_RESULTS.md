# Test Plan & Execution Results (Objective 11)

## 1. Test Suite Registry

| Suite | File | Scope | Test Count | Status |
|---|---|---|---|---|
| Unit (Pricing) | `tests/unit/pricing.test.js` | Rounding, line totals, tier brackets, promo codes, tax-exempt orders | 6 | Passed |
| Unit (Inventory) | `tests/unit/inventory.test.js` | Normalization, defensive copying, category indexing, reserve/release | 4 | Passed |
| Edge Cases & Errors | `tests/edge-cases/validationAndErrors.test.js` | NaN/Infinity, negative inputs, atomic reservation failures, payment errors, double-cancel | 7 | Passed |
| Integration | `tests/integration/orderService.test.js` | `OrderService` + `InventoryStore` + `pricing` + spy/stub `paymentGateway` rollbacks | 4 | Passed |
| System (HTTP API) | `tests/system/api.system.test.js` | Live HTTP server on port `0`, persistence, `400`/`404`/`413` error mapping | 3 | Passed |
| User Acceptance (UAT) | `tests/uat/userAcceptance.test.js` | End-to-end customer checkout, stockout conflict, cancellation restock, declined retry | 2 | Passed |
| Performance | `tests/performance/benchmark.test.js` | 10k `O(1)` catalog lookups (`<100ms`), 1k order creations (`<500ms`) | 2 | Passed |
| **Total** | **7 suites** | **Full testing pyramid** | **28** | **28 Passed, 0 Failed** |

## 2. Observed Code Coverage (`npm run test:coverage`)

| File | Line % | Branch % | Function % |
|---|---:|---:|---:|
| `src/errors.js` | 100.00% | 100.00% | 100.00% |
| `src/inventory.js` | 83.78% | 70.73% | 88.89% |
| `src/orderService.js` | 93.89% | 86.21% | 88.89% |
| `src/pricing.js` | 100.00% | 100.00% | 100.00% |
| `src/server.js` | 91.67% | 76.60% | 77.78% |
| **All Files** | **92.46%** | **84.48%** | **89.19%** |

## 3. Defect Log (Caught & Fixed During QA)

- **DEF-001 (System Test — Oversized Payload Handling)**:
  - **Symptom**: `POST /orders` with >64 KB body caused `SocketError: other side closed` in HTTP client instead of returning `413 Payload Too Large`.
  - **Root Cause**: `readJsonBody()` in `src/server.js` called `req.destroy()` immediately upon exceeding `MAX_BODY_BYTES`, tearing down the shared TCP socket before `sendJson()` could flush the `413` JSON response.
  - **Fix**: Replaced `req.destroy()` with `req.pause()` in `readJsonBody()` and added `Connection: close` on `413` responses in `sendJson()`. Verified by re-running `npm run test:coverage` (28/28 passing).
