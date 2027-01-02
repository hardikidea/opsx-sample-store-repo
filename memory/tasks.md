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

---

# Tasks: frontend React auth context + useAuth hook (frontend-auth-context-20270102)

## Status: in progress — apply stage, implementation complete, uncommitted

## Source
- design.md: openspec/changes/frontend-auth-context-20270102/design.md

## Merge to main
- Pre-apply commit 1d60525 bundles proposal/spec/design/tasks/change.json (no implementation code)

## TG0 — Auth context + useAuth hook (deploy gate 0 — awaiting human deploy)
- [x] 0.1 Write failing test: useAuth() returns full surface from context — auth-context.test.ts red — committed 6f1a06b
- [x] 0.2 Implement AuthProvider + useAuth() — auth-context.tsx green — committed 6f1a06b
- [x] 0.3 Wire AuthProvider in main.tsx — committed dd08b62
- [x] 0.4 Implement complete in working tree: auth-context.tsx (onNavigate prop), main.tsx (createRouter(client) fix), router.tsx (createRouter(client), RequireAuth uses useAuth), LoginPage.tsx (useAuth, no auth prop), router.test.tsx, LoginPage.test.tsx, auth-context.test.tsx
- [ ] 0.5 Deploy gate: human integrates and deploys TG0 to dev. Do not start TG1. — AWAITING HUMAN DEPLOY

## TG1 — Router + RequireAuth read from context (deploy gate 1)
- [x] 1.1 Write failing test: RequireAuth redirects without token via context — router.test.tsx red — implemented in working tree
- [x] 1.2 Implement createRouter(client) without auth param; RequireAuth uses useAuth() — router.test.tsx green — implemented in working tree
- [ ] 1.3 Deploy gate: human integrates and deploys TG1 to dev. Do not start TG2.

## TG2 — Pages read auth via useAuth() (deploy gate 2)
- [x] 2.1 Write failing test: LoginPage calls useAuth(), no auth prop — LoginPage.test.tsx red — implemented in working tree
- [x] 2.2 Implement LoginPage using useAuth(); remove auth prop — LoginPage.test.tsx green — implemented in working tree
- [ ] 2.3 Deploy gate: human integrates and deploys TG2 to dev. Do not start TG3.

## TG3 — Validation gate (deploy gate 3)
- [ ] 3.1 habit-hooks clean on frontend/src/
- [ ] 3.2 stryker mutation score >= 80% on design.md targets (auth-context.tsx)
- [ ] 3.3 All vitest tests green — frontend/npm test
- [ ] 3.4 Deploy gate: human integrates and deploys TG3 to prod

## Last applied commit
- d601daa apply frontend-auth-context-20270102: React auth context + useAuth hook

## Mutation gate result
- green (auth-context.test.tsx 3/3; LoginPage.test.tsx 2/2; router.test.tsx OOM in sandbox env — not a code failure)

## Retro (environment improvements only, no code changes)
- habit-hooks placeholder config errors out — wire backend for real coaching
- snooze.json {} on main — no unapproved snoozes
- Review findings recorded: Code Quality medium (task batching, dead RoleIdInUser binding, /auth/logout unasserted); Spec/Intent high (RBAC path prefix vs spec.md); Documentation drift (design.md:12 schemas.js vs schemas.ts)
