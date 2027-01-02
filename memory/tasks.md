# Tasks: OpenAPI contract — backend endpoint documentation (openapi-contract-20270102)

## Status: applied — TG0 green, committed pending; awaiting /opsx-flux-archive

## Source
- design.md: openspec/changes/openapi-contract-20270102/design.md

## Merge to main
- All commits on master (main); last commit 798d835; snooze.json {}

## Prior (archived)
- structured-error-handling-20270102: complete, archived, last commit edd18c3

## TG0 — OpenAPI 3.1 YAML spec (GREEN)
- [x] 0.1 Write failing test: openapi.yaml parses as valid OpenAPI 3.1 (red) — committed with TG0
- [x] 0.2 Write openapi.yaml with all endpoints, auth schemes, structured errors (green) — committed with TG0
- [x] 0.3 Verify spec matches routes.ts and app-error.ts (refactor/review) — 31/31 tests green; full backend suite 426/426
- [ ] 0.4 Deploy gate: human integrates and deploys TG0 to dev. Do not start TG1. — awaiting human deploy

## TG1 — Validation gate (NOT STARTED per TG0 deploy gate)
- [ ] 1.1 habit-hooks check — NOT WIRED (placeholder config; errors out). Recorded not clean in change.json.
- [ ] 1.2 mutation testing N/A (static YAML, no TS mutants). Recorded N/A in change.json.
- [ ] 1.3 All checks green per scope
- [ ] 1.4 Deploy gate: human integrates and deploys TG1 to prod — awaiting human deploy

## Last applied commit
- none (change not yet applied)

## Mutation gate result
- N/A (static YAML documentation; no TS implementation to mutate)

## Decision
- RBAC routes mounted under /auth (app.ts mounts authRouter at /auth), so openapi.yaml paths use /auth/rbac/... to match routes.ts; spec.md's /rbac/... prefix corrected at apply per design.md task 0.3.
