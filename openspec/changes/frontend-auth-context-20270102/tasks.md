# Tasks: frontend React auth context + useAuth hook

## Status
planned

## Source
- spec.md: openspec/changes/frontend-auth-context-20270102/spec.md
- design.md: openspec/changes/frontend-auth-context-20270102/design.md

## TG0 — Auth context + useAuth hook (deploy gate 0)
- [ ] 0.1 Write failing test: useAuth() returns full surface from context — frontend/src/auth/auth-context.test.ts red — Verify: vitest run on auth-context.test.ts fails
- [ ] 0.2 Implement AuthProvider + useAuth() — auth-context.tsx green — Verify: auth-context.test.ts passes
- [ ] 0.3 Wire AuthProvider in main.tsx — Verify: source inspection; app mounts
- [ ] 0.4 Deploy gate: human integrates and deploys TG0 to dev. Do not start TG1.

## TG1 — Router + RequireAuth read from context (deploy gate 1)
- [ ] 1.1 Write failing test: RequireAuth redirects without token via context — router.test.tsx red — Verify: vitest run on router.test.tsx fails
- [ ] 1.2 Implement createRouter(client) without auth param; RequireAuth uses useAuth() — router.test.tsx green — Verify: vitest run on router.test.tsx passes
- [ ] 1.3 Deploy gate: human integrates and deploys TG1 to dev. Do not start TG2.

## TG2 — Pages read auth via useAuth() (deploy gate 2)
- [ ] 2.1 Write failing test: LoginPage calls useAuth(), no auth prop — LoginPage.test.tsx red — Verify: vitest run on LoginPage.test.tsx fails
- [ ] 2.2 Implement LoginPage using useAuth(); remove auth prop — LoginPage.test.tsx green — Verify: vitest run on LoginPage.test.tsx passes
- [ ] 2.3 Deploy gate: human integrates and deploys TG2 to dev. Do not start TG3.

## TG3 — Validation gate (deploy gate 3)
- [ ] 3.1 habit-hooks clean on frontend/src/ — Verify: habit-hooks check passes
- [ ] 3.2 stryker mutation score >= 80% on design.md targets (auth-context.tsx) — Verify: frontend/npm run mutation
- [ ] 3.3 All vitest tests green — Verify: frontend/npm test
- [ ] 3.4 Deploy gate: human integrates and deploys TG3 to prod

## Merge to main
- All TG commits pushed to origin/master (main); habit-hooks clean; snooze.json {}
