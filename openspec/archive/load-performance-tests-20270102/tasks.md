# Tasks: Load and performance tests under the testing hood

## Status: planned

## Source
- spec.md: openspec/changes/load-performance-tests-20270102/spec.md (approved)
- design.md: openspec/changes/load-performance-tests-20270102/design.md (approved)

## Merge to main
- All commits on master (main); working tree clean; snooze.json {}

## TG0 — Change artifacts (pre-apply bundle)
- [ ] 0.1 Write proposal.md (max 150 lines) — Verify: openspec validate --all --strict clean
- [ ] 0.2 Write spec.md (contracts/interfaces only) — Verify: design story entry requires approved spec.md
- [ ] 0.3 Write design.md (max 250 lines, mutation tests red) — Verify: openspec validate --all --strict clean
- [ ] 0.4 Write tasks.md + change.json — Verify: stage = proposed
- [ ] 0.5 Pre-apply commit: bundle proposal.md, spec.md, design.md, tasks.md, change.json — Verify: green commit (no implementation code)

## TG1 — Frontend browser performance (Playwright + web-vitals) — prerequisite: TG0
- [ ] 1.1 Add web-vitals to e2e/package.json devDependencies — Verify: npm install succeeds
- [ ] 1.2 Write failing frontend CWV test: root page LCP/CLS/INP within budget — red (playwright)
- [ ] 1.3 Implement frontend perf spec for root page — green (playwright)
- [ ] 1.4 Write failing frontend CWV tests: login, profile, roles, permissions, user-management — red
- [ ] 1.5 Implement frontend perf specs for all five pages — green
- [ ] 1.6 All frontend perf tests green — Verify: playwright test on e2e/tests/perf/ green
- [ ] 1.7 Deploy gate: human integrates and deploys TG1 to dev — awaiting human deploy

## TG2 — Backend concurrent load (supertest + vitest) — prerequisite: TG1
- [ ] 2.1 Write failing backend load test: /health handles 50 concurrent x 20 iterations — red (vitest)
- [ ] 2.2 Implement /health load test — green (vitest)
- [ ] 2.3 Write failing backend load test: /auth/me handles 50 concurrent x 20 iterations with seeded admin token — red
- [ ] 2.4 Implement /auth/me load test — green (vitest)
- [ ] 2.5 Assert thresholds: error-rate < 1%, p95 latency < 500ms — Verify: vitest green
- [ ] 2.6 All backend load tests green — Verify: vitest green on backend/src/__tests__/load/load.test.ts
- [ ] 2.7 Deploy gate: human integrates and deploys TG2 to dev — awaiting human deploy

## TG3 — Validation gate — prerequisite: TG2
- [ ] 3.1 tsc clean — Verify: tsc --noEmit (root, e2e/, backend/)
- [ ] 3.2 eslint --max-warnings 0 clean — Verify: eslint on touched files
- [ ] 3.3 habit-hooks check — Verify: clean (exit 0); snooze.json {}
- [ ] 3.4 stryker mutation — N/A (test-only change, no design.md runtime targets); record N/A in change.json
- [ ] 3.5 All tests green — Verify: vitest + playwright green
- [ ] 3.6 habit-hooks-review sub-agent — Verify: CLEAN verdict
- [ ] 3.7 Deploy gate: human integrates and deploys to prod — awaiting human deploy

## Last applied commit
- none (change not yet applied)

## Mutation gate result
- N/A (test-only change; no src/auth/**/*.ts implementation to mutate)
