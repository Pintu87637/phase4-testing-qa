# Phase 4: Testing and Quality Assurance (`OrderFlow QA`)

A hands-on, zero-dependency Node.js (v24+) project implementing all **Phase 4: Testing & Quality Assurance** objectives step by step.

## Project Structure

```text
phase4-testing-qa/
├── package.json
├── README.md
├── src/
│   ├── errors.js              # Typed domain/HTTP errors (400, 404, 409, 413, 502)
│   ├── pricing.js             # Pure pricing, discounts, tax & integer-cent rounding
│   ├── inventory.js           # O(1) Map-indexed inventory store with atomic reservations
│   ├── orderService.js        # Order orchestration with compensating rollbacks & DI
│   └── server.js              # Native HTTP REST API with payload limits & request IDs
├── tests/
│   ├── unit/                  # Isolated component tests (pricing, inventory)
│   ├── edge-cases/            # Negative inputs, boundaries, rollbacks & double-cancel guards
│   ├── integration/           # Cross-module contracts (Service + Inventory + Pricing + Gateway)
│   ├── system/                # End-to-end HTTP server tests on ephemeral port
│   ├── uat/                   # Real-world customer & ops Given/When/Then scenarios
│   └── performance/           # Latency & throughput SLA benchmarks
└── docs/
    ├── STEP_BY_STEP_GUIDE.md  # Walkthrough of Objectives 1–12
    ├── CODE_REVIEW_CHECKLIST.md
    └── TEST_PLAN_AND_RESULTS.md
```

## Quick Commands

```powershell
# Run all tests
npm test

# Run individual testing layers
npm run test:unit
npm run test:edge
npm run test:integration
npm run test:system
npm run test:uat
npm run test:perf

# Run tests with code coverage report
npm run test:coverage
```
