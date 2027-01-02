# Proposal: Load and performance tests under the testing hood

## Status
proposed

## One-line summary
Add frontend browser performance measurement (Core Web Vitals via Playwright + web-vitals) and backend concurrent load tests (supertest + vitest) against locally running services, runnable in local dev.

## Problem
The enterprise-gaps-scratchpad lists "Load / performance tests" as a missing Testing capability. The repo has unit tests (vitest), contract tests (OpenAPI), and e2e smoke/auth/RBAC tests, but no performance or load coverage: no frontend page-load metrics (LCP/CLS/INP) and no backend concurrency behavior under load. Backend rate limiting (Redis) exists but is untested under concurrent load.

## Proposed change
- Frontend browser perf: Playwright + web-vitals measuring Core Web Vitals (LCP < 2.5s, CLS < 0.1, INP < 200ms) on all five frontend pages plus app root, in e2e/tests/perf/, against locally started frontend (:5173) + backend (:3000).
- Backend concurrent load: supertest + vitest sending 50 concurrent requests x 20 iterations per endpoint against /health and /auth/me (seeded admin token), thresholds error-rate < 1% and p95 latency < 500ms, in backend/src/__tests__/load/load.test.ts.
- Both runnable in local dev only; no CI wiring in this slice.

## Scope (in / out)
- In: frontend Core Web Vitals measurement; backend concurrent-load smoke test; local-dev execution; thresholds as pass/fail gates.
- Out: CI pipeline wiring; k6/artillery/Lighthouse tooling; production alerting; stress/spike/soak profiles; frontend SSR metrics.

## Budgets
- proposal.md lines: max 150
- design.md lines: max 250

## Acceptance criteria
- [ ] AC1: Frontend CWV measured on all pages + root, thresholds enforced — Verify: playwright test green
- [ ] AC2: Backend /health and /auth/me handle 50 concurrent x 20 iterations — Verify: vitest green
- [ ] AC3: Backend error-rate < 1% and p95 < 500ms — Verify: vitest green
- [ ] AC4: One new devDependency (web-vitals); otherwise reuses Playwright + supertest+vitest — Verify: e2e/package.json

## Approval
- Control plane PR: pending
- Approved by: <owner> at <date>
