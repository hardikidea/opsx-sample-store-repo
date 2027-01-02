# Frontend RBAC Domain Design

## Status
design

## Source
- spec.md: openspec/changes/frontend-rbac-20270102/spec.md

## Feature flag
No feature flag. All pages are on the default trunk; unauthenticated access redirects to /login via auth guard.

## Data & integrations
- Persistence: none (localStorage only; no DB migrations)
- External integrations: backend /auth/* RBAC API at VITE_BACKEND_URL (existing, no changes)
- Auth: Bearer token from localStorage; refresh via POST /auth/refresh on 401

## Existing files/patterns (codebase context)
- Frontend infra: frontend/src/infrastructure/clock.ts — Clock.create() / Clock.createNull() Nullables pattern (backend/src/infrastructure/clock.ts same)
- Backend auth domain: backend/src/auth/ — controllers/services/repositories, routes at /auth/rbac/* (backend/src/auth/routes.ts:114-203)
- Backend error mapping: backend/src/app.ts:27-37 maps expected errors to 4xx, 500 only for unexpected
- Frontend tests: vitest + @testing-library/react (frontend/src/__tests__/App.test.tsx)
- Frontend env: VITE_BACKEND_URL=http://localhost:3000 (frontend/.env.development:2)

## Twin and first-instance audit
Twin: backend/src/validation/index.ts (validate() middleware) — new frontend API client is analogous (request wrapper + error shape); no shared structure to extract, no prep task needed.
First instance: react-router-dom is new to frontend (package.json has react/react-dom only); Bearer-token HTTP wrapper is new; localStorage TokenStorage with create()/createNull() is new. Prep task 0.1 adds react-router-dom and the Nullables storage helper before pages are built.

## Implementation

### Directory layout
frontend/src/
  api/client.ts          — fetch wrapper: Bearer token from localStorage, 401 refresh + single retry
  api/client.test.ts     — mutation target
  auth/storage.ts        — localStorage TokenStorage with create()/createNull()
  auth/storage.test.ts   — mutation target
  auth/auth-state.ts     — login/logout/refresh orchestration
  auth/auth-state.test.ts
  pages/LoginPage.tsx    — login form, POST /auth/login, redirect to /profile
  pages/LoginPage.test.tsx
  pages/ProfilePage.tsx  — GET /auth/me, renders user fields
  pages/ProfilePage.test.tsx
  pages/RolesPage.tsx    — CRUD /rbac/roles/*
  pages/RolesPage.test.tsx
  pages/PermissionsPage.tsx — CRUD /rbac/permissions
  pages/PermissionsPage.test.tsx
  pages/UserManagementPage.tsx — assign/revoke by manual userId
  pages/UserManagementPage.test.tsx
  router.tsx             — react-router-dom routes + auth guard
  router.test.tsx

### Key behaviors
1. API client reads token from localStorage on each request; attaches Authorization header.
2. On 401: if refresh in flight, queue request; else POST /auth/refresh with stored refresh token; retry original once.
3. On refresh failure: clear localStorage, navigate to /login.
4. Login: POST /auth/login, store access+refresh tokens, navigate to /profile.
5. Logout: clear localStorage, navigate to /login.
6. Protected routes redirect unauthenticated to /login.

### Mutation tests red (stryker, design.md targets — expected to survive before implementation)
- client.ts: bearer header omitted → request sent without Authorization
- client.ts: 401 refresh not attempted → error propagates without retry
- storage.ts: clear() does not remove localStorage keys
- auth-state.ts: login does not store refresh token
- router.tsx: protected route renders without token
- RolesPage.ts: create role with empty name still calls API
- UserManagementPage.ts: non-UUID userId sent to API

### Test approach
- vitest + @testing-library/react
- vitest-fetch-mock for HTTP stubbing
- localStorage mocked in test setup
- Nullables: storage.create() / createNull()

### Observability / rollback / deploy order
- Observability: none beyond existing console.error in backend error handler; frontend logs failed requests to console
- Rollback: revert frontend commit; backend unchanged so no backend rollback needed
- Deploy order: frontend deploys against existing backend (no backend change); safe to deploy independently

### Budgets
- design.md lines: ~120 (max 250)

## Links
- change.json: openspec/changes/frontend-rbac-20270102/change.json
