# Tasks: frontend User/Role/Permissions domain layer

## Status
completed

## Source
- design.md: openspec/changes/frontend-rbac-20270102/design.md

## TG0 — Prerequisite refactoring (deploy gate 0)
- [x] 0.1 Add react-router-dom to frontend/package.json + lockfile — `npm ci` and `npm run build` succeed
- [x] 0.2 Create frontend/src/auth/storage.ts with Nullables create()/createNull() — storage.test.ts passes (createNull returns deterministic stub)
- [x] 0.3 Deploy gate: human integrates and deploys TG0 to dev. Do not start TG1.

## TG1 — API client + token storage
- [x] 1.1 Write failing test: client attaches Bearer token from localStorage — api/client.test.ts red
- [x] 1.2 Implement createClient with Bearer header — api/client.test.ts green
- [x] 1.3 Write failing test: client retries once on 401 after refresh — api/client.test.ts red
- [x] 1.4 Implement 401 refresh + single retry — api/client.test.ts green
- [x] 1.5 Write failing test: storage clear() removes tokens — auth/storage.test.ts red
- [x] 1.6 Implement localStorage storage create()/createNull() — auth/storage.test.ts green

## TG2 — Auth state + router + auth guard
- [x] 2.1 Write failing test: auth-state login stores tokens, logout clears — auth/auth-state.test.ts red
- [x] 2.2 Implement AuthState login/logout — auth/auth-state.test.ts green
- [x] 2.3 Write failing test: protected route redirects to /login without token — router.test.ts red
- [x] 2.4 Implement react-router-dom routes + auth guard — router.test.ts green

## TG3 — Pages: Login + Profile
- [x] 3.1 Write failing test: LoginPage submits credentials, stores tokens, redirects — pages/LoginPage.test.tsx red
- [x] 3.2 Implement LoginPage — pages/LoginPage.test.tsx green
- [x] 3.3 Write failing test: ProfilePage fetches /auth/me with Bearer token, renders user fields — pages/ProfilePage.test.tsx red
- [x] 3.4 Implement ProfilePage — pages/ProfilePage.test.tsx green

## TG4 — Pages: Roles + Permissions + User Management
- [x] 4.1 Write failing test: RolesPage lists/creates roles via /rbac/roles/* — pages/RolesPage.test.tsx red
- [x] 4.2 Implement RolesPage CRUD — pages/RolesPage.test.tsx green
- [x] 4.3 Write failing test: PermissionsPage lists/creates permissions via /rbac/permissions — pages/PermissionsPage.test.tsx red
- [x] 4.4 Implement PermissionsPage — pages/PermissionsPage.test.tsx green
- [x] 4.5 Write failing test: UserManagementPage assigns/revokes by userId — pages/UserManagementPage.test.tsx red
- [x] 4.6 Implement UserManagementPage — pages/UserManagementPage.test.tsx green

## TG5 — Validation gate (deploy gate 5)
- [x] 5.1 habit-hooks clean on frontend/src/
- [x] 5.2 stryker mutation score >= 80% on design.md targets (api/client.ts, auth/storage.ts, router.tsx, pages/*)
- [x] 5.3 All vitest tests green (frontend/npm test)
- [x] 5.4 Deploy gate: human integrates and deploys TG5 to prod

## Merge to main
- All TG commits pushed to origin/master (main); habit-hooks clean; snooze.json {}
