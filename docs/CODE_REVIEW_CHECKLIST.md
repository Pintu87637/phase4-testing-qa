# Peer Code Review Checklist (Objectives 9 & 10)

Use this rubric before approving pull requests to evaluate code quality, maintainability, and production readiness.

## 1. Correctness & Edge Cases
- [ ] Are boundary values (`0`, `-1`, empty arrays, `null`, `undefined`, max limits) explicitly handled?
- [ ] Are monetary values stored/computed in integer cents rather than floating-point numbers?
- [ ] Are multi-step state mutations atomic or protected by compensating rollbacks on failure?

## 2. Architecture & Maintainability
- [ ] Are pure domain logic, state persistence, orchestration, and HTTP transport cleanly separated?
- [ ] Are external dependencies (payment gateways, clocks, DBs) injected for deterministic testing?
- [ ] Do getters return defensive copies (`{ ...record }` / `structuredClone`) to prevent accidental external mutation?

## 3. Error Handling & Security
- [ ] Are domain errors typed (`ValidationError`, `ConflictError`, `NotFoundError`, `PaymentError`) rather than raw strings?
- [ ] Are HTTP request bodies size-bounded (`PayloadTooLargeError` -> `413`) and malformed JSON safely caught (`400`)?
- [ ] Do 500 responses hide internal stack traces while preserving request correlation (`X-Request-Id`)?

## 4. Performance & Scalability
- [ ] Are frequent lookups backed by `Map`/`Set` indexes (`O(1)`) rather than repeated linear scans (`O(n)`)?
- [ ] Do benchmark tests enforce latency SLAs?

## 5. Test Quality
- [ ] Do tests cover Unit, Edge-Case, Integration, System, UAT, and Performance layers?
- [ ] Are assertions specific (exact status codes, error classes, and post-failure state invariants)?
- [ ] Do all suites pass cleanly with high branch and line coverage?
