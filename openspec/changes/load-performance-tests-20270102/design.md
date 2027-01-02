# Design: Load and performance tests under the testing hood

## Status
designed

## Source
- spec.md: openspec/changes/load-performance-tests-20270102/spec.md (approved)

## Implementation boundary
Testing infrastructure only: new test files and fixtures; no backend runtime code, no frontend runtime code, no production behavior change.

## Technical Approach
- Frontend browser perf: Playwright (already installed in e2e/) navigates to locally started frontend (:5173); web-vitals library captures LCP, CLS, INP per page; thresholds asserted in Playwright specs under e2e/tests/perf/. Reuses the existing e2e BasePage/fixture pattern where useful.
- Backend concurrent load: supertest + vitest (already installed in backend/) sends 50 concurrent requests x 20 iterations per endpoint to GET /health and GET /auth/me (seeded admin bearer token obtained via /auth/login in beforeAll); asserts error-rate < 1% and p95 latency < 500ms under backend/src/__tests__/load/load.test.ts.
- Both target local dev only; dev servers started manually by the operator; no webServer/spawn in config.

## Architecture Decisions
### Decision: Playwright + web-vitals over Lighthouse CI
- Primary benefit: real-browser Core Web Vitals (LCP/CLS/INP) with lower overhead and no separate binary; Playwright already installed.
- Trade-off accepted: web-vitals is a new e2e devDependency; accepted because it is the standard CWV collection library.
- Compatibility: runs against the existing frontend dev server; no frontend runtime change.
### Decision: supertest + vitest over k6/artillery for backend load
- Primary benefit: no new dependency; reuses backend test stack already present.
- Trade-off accepted: not a true VU/ramp load generator; treated as a concurrency smoke test, revisited with k6 later if needed.
- Compatibility: fits backend vitest suite; no runtime change.

## Domains

| Domain | Existing or New | Notes |
|--------|-----------------|-------|
| testing | existing | vitest, supertest, Playwright already present |
| frontend perf | new | Core Web Vitals measurement via e2e Playwright |
| backend load | new | concurrent-request smoke test via backend vitest |

## Data Flow & Interfaces
```text
operator
   │
   ▼
frontend dev server (:5173) ──► Playwright + web-vitals ──► LCP/CLS/INP per page
backend dev server (:3000)   ──► supertest + vitest 50x20 ──► /health, /auth/me
```
- Key Interfaces / Contracts: web-vitals `onLCP`/`onCLS`/`onINP` callbacks; supertest `request(app)` concurrent batches; vitest `describe`/`it` with `expect` thresholds.

## File Changes
- `e2e/tests/perf/frontend-perf.spec.ts` (new) — Playwright CWV specs per page
- `backend/src/__tests__/load/load.test.ts` (new) — supertest+vitest concurrent load test
- `e2e/package.json` (modified) — add web-vitals devDependency

## Risks, Migration & Rollback
- Risks / Edge Cases: dev servers not running (connection errors); /auth/me needs seeded admin + valid token; CWV flakery on loaded dev machine; supertest+vitest is not a true load generator (concurrency smoke only).
- Migration / Rollback: add test files + web-vitals devDependency; rollback = delete the two test files and revert e2e/package.json; no data migration, no schema change.
- Deploy order: no exceptions.

## Mutation testing (scoped to this design.md target)
- Runner: stryker (backend/stryker.conf.mjs mutates src/auth/**/*.ts only)
- Threshold: 80% mutants killed
- Mutants written: N/A — test-only change adds no src/auth/**/*.ts implementation
- Result: red — no implementation code added yet; mutation gate N/A at apply (test-only change)

## UI/design pages (lazy ui-ux-pro-max)
- Applies: no — design targets testing infrastructure, not UI/design pages; ui-ux-pro-max not required.

## Coaching
- habit-hooks: clean at <date>
- habit-hooks-review (fresh sub-agent): clean at <date>

## Links
- apply: openspec/changes/load-performance-tests-20270102/ (pending)
