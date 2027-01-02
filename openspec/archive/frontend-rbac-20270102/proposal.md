# Proposal: frontend User/Role/Permissions domain layer

## Status
proposed

## One-line summary
Add a React frontend domain layer for Users, Roles, and Permissions that consumes the existing backend /auth/* RBAC API, with multi-page routing, Bearer-token auth via localStorage, and token refresh on 401.

## Problem
The backend already exposes a complete RBAC API (/auth/me, /rbac/roles/*, /rbac/permissions/*, /rbac/users/:userId/roles|permissions) but the frontend has no UI to use it. Only App and ClockDisplay exist; no auth, no router, no API client.

## Proposed change
Add frontend/src/{api,auth,pages,components,infrastructure} layers:
- API client wrapper: base URL from VITE_BACKEND_URL, Authorization: Bearer <token> from localStorage
- Token storage: localStorage only (access + refresh tokens)
- Pages: Login, Profile, Roles (CRUD), Permissions (CRUD), User Management (assign/revoke by manual userId)
- Routing: react-router-dom multi-page; auth guard redirects unauthenticated to Login
- On 401: refresh access token via stored refresh token; on refresh failure, clear localStorage + redirect to Login

## Scope (in / out)
- In: React pages, API client, token infra, router, vitest tests
- Out: backend changes, cookies, user list dropdown (no backend list-users endpoint), MFA UI

## Budgets
- proposal.md lines: ~55 (max 150)
- design.md lines: max 250

## Acceptance criteria
- [ ] Login posts credentials, stores access+refresh tokens in localStorage
- [ ] Profile GET /auth/me includes Bearer token, renders user fields
- [ ] Roles CRUD calls /rbac/roles/* with Bearer token
- [ ] Permissions CRUD calls /rbac/permissions/* with Bearer token
- [ ] User Management assigns/revokes roles/permissions by typed userId
- [ ] 401 triggers refresh; refresh failure clears storage + redirects to Login
- [ ] react-router-dom multi-page navigation between all pages
- [ ] mutation score >= 80% on design.md targets

## Approval
- Control plane PR: pending
- Approved by: <owner> at <date>
