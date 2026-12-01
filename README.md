# Phase 4: Testing and Quality Assurance (`OrderFlow QA`)

[![Phase 4 QA CI Pipeline](https://github.com/Pintu87637/phase4-testing-qa/actions/workflows/ci.yml/badge.svg)](https://github.com/Pintu87637/phase4-testing-qa/actions/workflows/ci.yml)

A hands-on, zero-dependency Node.js (v24+) internship project implementing all **Phase 4: Testing & Quality Assurance** objectives step by step, complete with automated GitHub Actions CI, PR/issue templates, and a formal internship QA report.

## Project Structure

```text
phase4-testing-qa/
├── .github/
│   ├── workflows/ci.yml                 # Automated CI pipeline (all 6 test layers + coverage)
│   ├── PULL_REQUEST_TEMPLATE.md         # PR QA verification checklist
│   └── ISSUE_TEMPLATE/                  # Bug report & test case proposal templates
├── src/
│   ├── errors.js                        # Typed domain/HTTP errors (400, 404, 409, 413, 502)
│   ├── pricing.js                       # Pure pricing, discounts, tax & integer-cent rounding
│   ├── inventory.js                     # O(1) Map-indexed inventory store with atomic reservations
│   ├── orderService.js                  # Order orchestration with compensating rollbacks & DI
│   └── server.js                        # Native HTTP REST API with payload limits & request IDs
├── tests/
│   ├── unit/                            # Isolated component tests (pricing, inventory)
│   ├── edge-cases/                      # Negative inputs, boundaries, rollbacks & double-cancel guards
│   ├── integration/                     # Cross-module contracts (Service + Inventory + Pricing + Gateway)
│   ├── system/                          # End-to-end HTTP server tests on ephemeral port
│   ├── uat/                             # Real-world customer & ops Given/When/Then scenarios
│   └── performance/                     # Latency & throughput SLA benchmarks
├── docs/
│   ├── INTERNSHIP_REPORT.md             # Full formatted Internship Project Report
│   ├── STEP_BY_STEP_GUIDE.md            # Walkthrough of Phase 4 Objectives 1–12
│   ├── CODE_REVIEW_CHECKLIST.md         # Peer code review rubric
│   └── TEST_PLAN_AND_RESULTS.md         # Test case registry, coverage & defect log
├── scripts/generate_report_docx.ps1     # Reproducible Word (.docx) report generator
├── Internship_Phase4_Testing_QA_Report.docx
├── CONTRIBUTING.md                      # GitHub branching, PR & QA workflow
└── package.json
```

## Quick Commands

```powershell
# Start live HTTP server (http://localhost:3000)
npm start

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

## Documentation & Reports

- **Internship Report (`.docx`)**: [Internship_Phase4_Testing_QA_Report.docx](Internship_Phase4_Testing_QA_Report.docx)
- **Internship Report (Markdown)**: [docs/INTERNSHIP_REPORT.md](docs/INTERNSHIP_REPORT.md)
- **Step-by-Step Guide (Objectives 1–12)**: [docs/STEP_BY_STEP_GUIDE.md](docs/STEP_BY_STEP_GUIDE.md)
- **Test Plan, Coverage & Defect Log**: [docs/TEST_PLAN_AND_RESULTS.md](docs/TEST_PLAN_AND_RESULTS.md)
- **Peer Code Review Checklist**: [docs/CODE_REVIEW_CHECKLIST.md](docs/CODE_REVIEW_CHECKLIST.md)
- **GitHub Contribution & CI Workflow**: [CONTRIBUTING.md](CONTRIBUTING.md)
