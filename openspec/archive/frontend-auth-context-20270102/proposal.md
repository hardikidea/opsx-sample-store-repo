# Proposal: frontend React auth context + useAuth hook

## Status
proposed

## One-line summary
Add a React context provider and useAuth() hook so any component reads/writes auth state without prop-drilling AuthState through the router and pages.

## Problem
AuthState is constructed in main.tsx and passed imperatively through createRouter(client, auth) -> RequireAuth -> pages as a prop. Every page that needs login/logout/isAuthenticated must receive auth as an explicit prop, creating prop-drilling and preventing components deeper in the tree from reading auth state. There is no React-integrated useAuth() hook or context provider.

## Proposed change
- Add frontend/src/auth/auth-context.tsx: AuthProvider + useAuth() hook exposing login, logout, isAuthenticated, getToken, onAuthStateChange.
- Wrap RouterProvider with AuthProvider in main.tsx.
- createRouter(client) drops the auth param; RequireAuth reads auth from context via useAuth().
- Pages (LoginPage, ProfilePage, RolesPage, PermissionsPage, UserManagementPage) call useAuth() internally instead of receiving auth as a prop.
- Update page tests to render within AuthProvider.
- No new external I/O; reuses existing TokenStorage.create()/createNull() and ApiClient.create()/createNull() factories.

## Scope (in / out)
- In: React auth context, useAuth hook, provider wiring in main.tsx, router/page signature changes, test updates.
- Out: client data caching (option 2 from explorer), new API endpoints, MFA, cookie auth, Zustand/Redux.

## Budgets
- proposal.md lines: max 150
- design.md lines: max 250

## Acceptance criteria
- [ ] AC1: useAuth() exposes login/logout/isAuthenticated/getToken/onAuthStateChange from context — Verify: hook unit test
- [ ] AC2: pages read auth via useAuth(), no auth prop — Verify: page components have no auth prop
- [ ] AC3: main.tsx wraps router in AuthProvider — Verify: source inspection
- [ ] AC4: all existing vitest tests pass — Verify: frontend/npm test green

## Approval
- Control plane PR: pending
- Approved by: <owner> at <date>
