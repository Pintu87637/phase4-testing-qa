# Internship Project Report — Phase 4: Testing and Quality Assurance (`OrderFlow QA`)

**Author**: Mrutyunjaya Mohapatra (`mrutyunjayamohapatra840@gmail.com`)  
**GitHub Repository**: https://github.com/Pintu87637/phase4-testing-qa  
**Date**: December 1, 2026  
**Technology Stack**: Node.js v24.11.0 (`node:test`, `node:assert/strict`, `node:http`, `node:perf_hooks`), PowerShell OpenXML, GitHub Actions CI  

---

## 1. Executive Summary
Quality and reliability distinguish prototype scripts from production-grade software. During Phase 4 of the internship, the **OrderFlow QA** backend microservice was designed, implemented, tested, debugged, benchmarked, peer-reviewed, and integrated into an automated GitHub Actions CI pipeline. Using zero external npm dependencies, the project demonstrates the complete software testing pyramid—Unit, Edge-Case/Negative, Integration, System, User Acceptance (UAT), and Performance testing—achieving **28/28 passing tests (100% pass rate)** and **92.46% overall line coverage**.

---

## 2. Phase 4 Learning Objectives & Implementation Mapping

| Objective | Focus Area | Concrete Implementation in `OrderFlow QA` |
|---|---|---|
| 1–2 | Quality & Robustness Mindset | Layered modular codebase (`src/`) with typed domain errors and strict input contracts |
| 3 | Testing Methodologies | 6 distinct test layers under `tests/` (`unit`, `edge-cases`, `integration`, `system`, `uat`, `performance`) |
| 4 | Unit Testing in Isolation | `tests/unit/pricing.test.js` & `tests/unit/inventory.test.js` testing pure functions & store state |
| 5 | Integration Testing | `tests/integration/orderService.test.js` verifying `OrderService` + `InventoryStore` + `pricing` + stubbed `paymentGateway` |
| 6 | Edge Cases & Error Handling | `tests/edge-cases/validationAndErrors.test.js` testing `NaN`, `Infinity`, boundaries, atomicity, and double-cancel guards |
| 7 | Debugging Techniques | Identified and fixed **DEF-001** (HTTP `413` premature socket close) discovered during system testing |
| 8 | Performance Optimization | $O(1)$ `Map` SKU/category indexes; SLA benchmarks (`26.41 ms` for 10k lookups; `37.69 ms` for 1k orders) |
| 9–10 | Peer Code Review & Standards | `docs/CODE_REVIEW_CHECKLIST.md` & `.github/PULL_REQUEST_TEMPLATE.md` enforcing quality gates |
| 11 | Test Documentation & Logs | `docs/TEST_PLAN_AND_RESULTS.md`, `docs/INTERNSHIP_REPORT.md`, and `Internship_Phase4_Testing_QA_Report.docx` |
| 12 | Production-Ready Engineering | Automated GitHub Actions CI pipeline (`.github/workflows/ci.yml`) running on every push and PR |

---

## 3. System Architecture (`src/`)
The application separates pure domain rules, indexed state, transaction orchestration, and HTTP transport:
- `src/errors.js`: Typed error hierarchy (`ValidationError` → `400`, `NotFoundError` → `404`, `ConflictError` → `409`, `PayloadTooLargeError` → `413`, `PaymentError` → `502`).
- `src/pricing.js`: Deterministic integer-cent pricing (`roundCents`, `calculateLineTotalCents`, `getTieredDiscountPercent`, `calculatePromoDiscountCents`, `calculateOrderTotals`) eliminating IEEE-754 floating-point drift.
- `src/inventory.js`: `InventoryStore` backed by `_bySku` and `_byCategory` `Map` structures for $O(1)$ lookups, defensive copies on reads, and atomic two-phase `reserveItems()` / `releaseItems()`.
- `src/orderService.js`: `OrderService` with dependency injection (`inventory`, `paymentGateway`, `clock`) and compensating inventory rollbacks if promo validation or payment capture fails.
- `src/server.js`: Native `node:http` REST API exposing `GET /health`, `GET /products`, `GET /products/:sku`, `POST /orders`, `GET /orders`, `GET /orders/:id`, and `POST /orders/:id/cancel` with `X-Request-Id` tracing and 64 KB body protection.

---

## 4. Test Suite & Observed Coverage Results
Executed via `npm run test:coverage` on Node.js v24.11.0:
- **Total Suites**: 7 | **Total Tests**: 28 | **Passed**: 28 | **Failed**: 0 | **Duration**: 374.40 ms
- **Code Coverage**: **92.46%** Lines | **84.48%** Branches | **89.19%** Functions

| Module | Line % | Branch % | Function % |
|---|---:|---:|---:|
| `src/errors.js` | 100.00% | 100.00% | 100.00% |
| `src/pricing.js` | 100.00% | 100.00% | 100.00% |
| `src/orderService.js` | 93.89% | 86.21% | 88.89% |
| `src/server.js` | 91.67% | 76.60% | 77.78% |
| `src/inventory.js` | 83.78% | 70.73% | 88.89% |

---

## 5. Debugging & Defect Resolution Case Study (`DEF-001`)
- **Discovery**: Automated system test `maps malformed JSON, missing routes, and oversized payloads to proper HTTP error codes` failed with `TypeError: fetch failed` (`SocketError: other side closed`).
- **Root Cause**: In `src/server.js`, `readJsonBody()` invoked `req.destroy()` immediately when payload size exceeded `MAX_BODY_BYTES` (64 KB), closing the shared TCP socket before `sendJson()` could flush the `413 Payload Too Large` JSON response.
- **Resolution**: Replaced `req.destroy()` with `req.pause()` in `readJsonBody()` and added `Connection: close` for `413` responses in `sendJson()`. Re-running `npm run test:coverage` confirmed all 28 tests passing.

---

## 6. Performance Benchmarking
- **Catalog Lookup SLA (`< 100 ms`)**: 10,000 indexed SKU lookups across a 5,000-item catalog completed in **26.41 ms** via `Map` indexing (`O(1)` vs `O(n)` array scan).
- **Order Throughput SLA (`< 500 ms`)**: 1,000 end-to-end `OrderService.createOrder()` calls completed in **37.69 ms**.

---

## 7. Complete GitHub Process, CI/CD Pipeline & Governance
To make quality enforcement repeatable across every commit and collaborator, the complete GitHub engineering process is implemented in the repository:

### 7.1 Git Repository Setup & Release History
- Initialized Git repository on `main` (`git init -b main`) with [.gitignore](../.gitignore) excluding `node_modules/`, `*.cpuprofile`, and `.DS_Store`.
- Configured remote `origin` → `https://github.com/Pintu87637/phase4-testing-qa.git` with signed commits (`e1ca401`, `7f965ea`, `dd4a79b`).

### 7.2 Branching Strategy & Local Pre-Push Gate (`CONTRIBUTING.md`)
- Protected `main` workflow: feature work uses `feat/<name>`, defect fixes use `fix/<defect-id>-<name>`, and documentation updates use `docs/<name>`.
- Before pushing any branch, contributors run all 6 testing layers plus `npm run test:coverage`.

### 7.3 Pull Request Template & Peer Code Review (`.github/PULL_REQUEST_TEMPLATE.md`)
- Every PR automatically loads a mandatory QA checklist verifying `test:unit`, `test:edge`, `test:integration`, `test:system`, `test:uat`, `test:perf`, `test:coverage`, and adherence to `docs/CODE_REVIEW_CHECKLIST.md` (correctness, atomicity, defensive copies, typed error codes, security limits, and $O(1)$ indexing).

### 7.4 QA Issue & Defect Templates (`.github/ISSUE_TEMPLATE/`)
- `bug_report.md` (`[DEFECT]`): Captures endpoint/module, input payload, observed vs. expected behavior, severity (`Critical` / `High` / `Medium` / `Low`), `X-Request-Id` trace header, and Node.js version.
- `test_case_request.md` (`[TEST]`): Captures testing layer and `Given / When / Then` acceptance criteria for new unit, edge-case, integration, or UAT tests.

### 7.5 Automated GitHub Actions CI Pipeline (`.github/workflows/ci.yml`)
- **Triggers**: Automatically executes on `push` to `main` and `pull_request` targeting `main`.
- **Environment**: `ubuntu-latest` with Node.js `24.x` (`actions/checkout@v4` + `actions/setup-node@v4`).
- **Pipeline Stages**: Runs `npm run test:unit` → `test:edge` → `test:integration` → `test:system` → `test:uat` → `test:perf` → `test:coverage`, surfacing live build status via the CI badge in `README.md`.

---

## 8. Conclusion
Through structured testing across all layers, proactive edge-case hardening, real defect debugging, performance SLA enforcement, and automated GitHub Actions CI, **OrderFlow QA** achieves reliable, maintainable, production-ready quality.
