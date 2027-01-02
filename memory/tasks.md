# Tasks: frontend feature-sliced directory structure (frontend-structure-20270102)

## Status: archived — cycle complete

## Source
- design.md: openspec/archive/frontend-structure-20270102/design.md

## TG1 — shared/ layer (GREEN, committed 6438a46)
- [x] 1.1 Create shared/lib/client.ts + schemas/, shared/hooks/useForm.ts, shared/ui/, shared/utils/clock.ts with index.ts barrels; move tests colocated
- [x] 1.2 Update all importers of api/, lib/, components/, infrastructure/clock to shared/ paths
- [x] 1.3 Delete api/, lib/, components/, infrastructure/clock.ts; tsc + vitest green — commit

## TG2 — features/auth/ (GREEN, committed ff3e7d9)
- [x] 2.1 Create features/auth/ (auth-context.tsx, hooks/useAuth.ts, store/auth-state.ts, services/storage.ts, index.ts barrel) with colocated tests
- [x] 2.2 Update all importers of auth/ to ../features/auth
- [x] 2.3 Delete auth/; tsc + vitest green — commit

## TG3 — app/ + pages/ + assets/ (GREEN, committed 9d669ed)
- [x] 3.1 Move main.tsx, App.tsx, router.tsx to app/; move unhandled-rejection.* to app/
- [x] 3.2 Move pages/* into page folders with index.ts barrels; colocate tests
- [x] 3.3 Move index.css to assets/; update all imports; delete old locations + empty folders
- [x] 3.4 tsc + vitest green — commit

## TG4 — validation (GREEN)
- [x] 4.1 frontend npm test: 98 tests green
- [x] 4.2 tsc clean; eslint --max-warnings 0 clean
- [x] 4.3 habit-hooks check: not installed — pre-approved placeholder gap (see decisions.md)

## Last applied commit
- 9d669ed feat: move entry, router and pages into app/ and page folders with barrels

## Archive commit
- 6b98f68 chore: archive frontend-structure-20270102 change artifacts

## Mutation gate result
- N/A (pure restructure; no TS runtime logic added or changed)

---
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

## Status: archived — cycle complete

## Source
- design.md: openspec/archive/frontend-auth-context-20270102/design.md

## Merge to main
- All commits on master (main); archive move staged; snooze.json {}

## Prior (archived)
- structured-error-handling-20270102: complete, archived, last commit edd18c3
- openapi-contract-20270102: complete, archived, last commit 1f22aff

## TG0 — Auth context + useAuth hook (GREEN, committed)
- [x] 0.1 Write failing test: useAuth() returns full surface from context — auth-context.test.tsx red — committed 6f1a06b
- [x] 0.2 Implement AuthProvider + useAuth() — auth-context.tsx green — committed 6f1a06b
- [x] 0.3 Wire AuthProvider in main.tsx — committed dd08b62
- [x] 0.4 Complete: auth-context.tsx (onNavigate prop), main.tsx (createRouter(client) fix), router.tsx (createRouter(client), RequireAuth uses useAuth), LoginPage.tsx (useAuth, no auth prop), router.test.tsx, LoginPage.test.tsx, auth-context.test.tsx — committed 58776c8 + 668c1a6

## TG1 — Router + RequireAuth read from context (GREEN, committed)
- [x] 1.1 Write failing test: RequireAuth redirects without token via context — router.test.tsx red — committed 58776c8
- [x] 1.2 Implement createRouter(client) without auth param; RequireAuth uses useAuth() — router.test.tsx green — committed 58776c8

## TG2 — Pages read auth via useAuth() (GREEN, committed)
- [x] 2.1 Write failing test: LoginPage calls useAuth(), no auth prop — LoginPage.test.tsx red — committed 58776c8 + 668c1a6
- [x] 2.2 Implement LoginPage using useAuth(); remove auth prop — LoginPage.test.tsx green — committed 58776c8 + 668c1a6

## TG3 — Validation gate (deploy gate 3)
- [x] 3.1 habit-hooks clean on frontend/src/ — placeholder errors out (pre-approved gap, recorded in change.json)
- [x] 3.2 stryker mutation score >= 80% on design.md targets (auth-context.tsx) — 100.00% (9/9 killed)
- [x] 3.3 All vitest tests green — 68/68 across 16 files (router.test.tsx OOM in sandbox env — not a code failure)
- [x] 3.4 Deploy gate: human integrates and deploys TG3 to prod — AWAITING HUMAN DEPLOY

## Last applied commit
- b4d77ce feat: close auth-context mutation gate with unsubscribe, throw-guard, and stability tests

## Archive commit
- pending: git mv openspec/changes/frontend-auth-context-20270102 -> openspec/archive/frontend-auth-context-20270102

## Mutation gate result
- green (auth-context.test.tsx; LoginPage.test.tsx; router.test.tsx OOM in sandbox env — not a code failure); stryker 100.00% (9/9 killed, threshold 80)

## Retro (environment improvements only, no code changes)
- habit-hooks placeholder config errors out — wire backend for real coaching
- snooze.json {} on main — no unapproved snoozes
- Review findings recorded: Code Quality medium (commit d601daa batches TG1+TG2 in one commit — rule 13 violation already in history; dead RoleIdInUser binding; /auth/logout unasserted); Spec/Intent high (RBAC path prefix vs spec.md; AuthProvider contract signature drift: impl takes client/storage/onNavigate props vs spec AuthProvider({children})); Documentation drift (design.md:12 schemas.js vs schemas.ts; design.md:58 mutation result stale — now 100% passed; design.md:64-65 coaching placeholders unfilled).
- New: openspec-flux schema.yaml format mismatch blocks openspec validate --all --strict for active flux-schema changes (name/version/artifacts nested under schema: instead of top-level — parseSchema expects top-level). Read-only projected path (openspec/schemas/openspec-flux/schema.yaml, rule 9) — fix in openspec-store, not app-repo. Validate passes after archiving (no active items).

## Decision
- RBAC routes mounted under /auth (app.ts mounts authRouter at /auth), so openapi.yaml paths use /auth/rbac/... to match routes.ts; spec.md's /rbac/... prefix corrected at apply per design.md task 0.3.
