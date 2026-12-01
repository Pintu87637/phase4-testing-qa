# Step-by-Step Implementation Guide (Phase 4 Objectives 1–12)

This guide maps each Phase 4 Testing & Quality Assurance objective directly to concrete implementation steps in this repository.

## Step 1 — Design Testable, Modular Code (Objectives 1, 2, 12)
- Separated pure calculation logic (`src/pricing.js`) from state management (`src/inventory.js`), orchestration (`src/orderService.js`), and HTTP transport (`src/server.js`).
- Used **integer cents** instead of floating-point dollars to eliminate IEEE-754 rounding bugs.
- Injected `paymentGateway` and `clock` into `OrderService` so time and external APIs are deterministic during testing.

## Step 2 — Unit Testing in Isolation (Objectives 3, 4)
- Files: `tests/unit/pricing.test.js`, `tests/unit/inventory.test.js`
- Command: `npm run test:unit`
- Verifies pure pricing formulas, exact bracket boundaries (`9999` vs `10000`, `19999` vs `20000`), defensive copying, and SKU normalization.

## Step 3 — Edge Cases & Error Handling (Objective 6)
- File: `tests/edge-cases/validationAndErrors.test.js`
- Command: `npm run test:edge`
- Validates `NaN`, `Infinity`, negative prices, zero/oversized quantities, expired/unknown promo codes, unmet minimum spends, partial stock failures (atomic all-or-nothing reservation), payment timeouts/declines, and double-cancellation prevention.

## Step 4 — Integration Testing Across Modules (Objectives 3, 5)
- File: `tests/integration/orderService.test.js`
- Command: `npm run test:integration`
- Uses spy/stub `paymentGateway` doubles to verify that `OrderService`, `InventoryStore`, and `pricing` share data accurately and perform **compensating stock rollbacks** when promo validation or payment capture fails.

## Step 5 — System Testing Over Live HTTP (Objective 3)
- File: `tests/system/api.system.test.js`
- Command: `npm run test:system`
- Boots the real `node:http` server on port `0`, exercises `/health`, `/products`, `/orders`, and verifies HTTP status mapping (`200`, `201`, `400`, `404`, `413`), request IDs, and body size guards.

## Step 6 — User Acceptance Testing / UAT (Objective 3)
- File: `tests/uat/userAcceptance.test.js`
- Command: `npm run test:uat`
- Tests real-world customer workflows in Given/When/Then structure: buying out stock, conflict for second buyer, cancelling & restocking, and recovering from a declined card retry.

## Step 7 — Debugging Techniques (Objective 7)
1. **Run a single failing test by name**:
   `node --test --test-name-pattern="atomic" tests/**/*.test.js`
2. **Attach Node Inspector / Chrome DevTools**:
   `node --inspect-brk --test tests/integration/orderService.test.js`
   Open `chrome://inspect` in Chrome or attach VS Code debugger to inspect call stacks and state before/after rollback.
3. **Structured Request Tracing**:
   Every HTTP response includes `X-Request-Id` and typed error names (`ValidationError`, `ConflictError`, `PaymentError`) for fast root-cause triage.

## Step 8 — Performance Optimization & Profiling (Objective 8)
- File: `tests/performance/benchmark.test.js`
- Command: `npm run test:perf`
- `InventoryStore` uses dual `Map` indexes (`_bySku` and `_byCategory`) for **O(1)** lookups instead of **O(n)** `Array.find` scans.
- Two-phase `reserveItems()` avoids unnecessary cloning during validation.
- Profile CPU hotspots anytime with:
  `node --cpu-prof tests/performance/benchmark.test.js`

## Step 9 — Peer Code Review & Standards (Objectives 9, 10)
- See `docs/CODE_REVIEW_CHECKLIST.md` for the structured peer review rubric covering correctness, modularity, defensive copies, error handling, and test coverage.

## Step 10 — Test Documentation & Results (Objective 11)
- See `docs/TEST_PLAN_AND_RESULTS.md` for the full test registry and observed execution results.
