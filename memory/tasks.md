# Tasks: OpenAPI contract — backend endpoint documentation (openapi-contract-20270102)

## Status: archived — cycle complete

## Source
- design.md: openspec/archive/openapi-contract-20270102/design.md

## Merge to main
- All commits on master (main); last commit 1f22aff chore: archive openapi-contract-20270102 change artifacts; working tree clean; snooze.json {}

## Prior (archived)
- structured-error-handling-20270102: complete, archived, last commit edd18c3

## TG0 — OpenAPI 3.1 YAML spec (GREEN, committed 59aa525)
- [x] 0.1 Write failing test: openapi.yaml parses as valid OpenAPI 3.1 (red)
- [x] 0.2 Write openapi.yaml with all endpoints, auth schemes, structured errors (green)
- [x] 0.3 Verify spec matches routes.ts and app-error.ts (refactor/review) — 31/31 tests green; full backend suite 426/426
- [x] 0.4 Deploy gate: human integrates and deploys TG0 to dev (TG0 applied, not deployed by agent)

## TG1 — Validation gate (NOT STARTED per TG0 deploy gate; pre-approved gaps recorded)
- [ ] 1.1 habit-hooks check — NOT WIRED (placeholder config; errors out)
- [ ] 1.2 mutation testing N/A (static YAML, no TS mutants)
- [x] 1.3 openspec validate --all --strict — clean (exit 0)
- [ ] 1.4 Deploy gate: human integrates and deploys TG1 to prod

## Last applied commit
- 59aa525 feat: add OpenAPI 3.1 backend contract spec

## Archive commit
- 1f22aff chore: archive openapi-contract-20270102 change artifacts

## Mutation gate result
- N/A (static YAML documentation; no TS implementation to mutate)

## Decision
- RBAC routes mounted under /auth (app.ts mounts authRouter at /auth), so openapi.yaml paths use /auth/rbac/... to match routes.ts; spec.md's /rbac/... prefix corrected at apply per design.md task 0.3.

## Retro (environment improvements only, no code changes)
- habit-hooks placeholder config errors out — wire backend for real coaching
- snooze.json {} on main — no unapproved snoozes
- Review findings recorded: Code Quality medium (task batching, dead RoleIdInUser binding, /auth/logout unasserted); Spec/Intent high (RBAC path prefix vs spec.md); Documentation drift (design.md:12 schemas.js vs schemas.ts)
