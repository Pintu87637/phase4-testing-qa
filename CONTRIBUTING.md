# Contributing & GitHub QA Workflow

This repository follows a production-grade GitHub engineering workflow aligned with **Phase 4: Testing and Quality Assurance**.

## 1. Branching Strategy
Never commit untested changes directly to `main`. Create a descriptive branch per task:
- `feat/<short-name>` — new features or test suites
- `fix/<defect-id>-<short-name>` — bug fixes and regression tests
- `docs/<short-name>` — documentation or QA report updates

```powershell
git checkout -b feat/new-test-suite
```

## 2. Local Verification Before Pushing
Every change must pass all 6 testing layers and coverage checks locally:

```powershell
npm run test:unit
npm run test:edge
npm run test:integration
npm run test:system
npm run test:uat
npm run test:perf
npm run test:coverage
```

## 3. Pull Request & Peer Review Process
1. Push your branch to GitHub (`git push -u origin <branch-name>`).
2. Open a Pull Request against `main` — the [Pull Request Template](.github/PULL_REQUEST_TEMPLATE.md) auto-populates the QA verification checklist.
3. Wait for the **Phase 4 QA CI Pipeline** (`.github/workflows/ci.yml`) to pass all automated checks on Node.js 24.x.
4. Complete peer review using [CODE_REVIEW_CHECKLIST.md](docs/CODE_REVIEW_CHECKLIST.md).
5. Squash-and-merge only when CI is green and all review comments are resolved.

## 4. Defect Reporting Process
Log bugs using the **Bug Report (QA Defect)** template (`.github/ISSUE_TEMPLATE/bug_report.md`) with exact steps, severity, and `X-Request-Id` trace headers.
