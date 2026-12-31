# Proposal: JWT authentication

## Status

proposed

## One-line summary

Add JWT authentication with access tokens (8h), rotated refresh tokens (1-day max), registration, login, password reset, MFA, and RBAC to the Express backend.

## Problem

The backend has no authentication. Every route is public. Users cannot register, log in, or be authorized. A JWT-based auth layer is the first security capability.

## Proposed change

Create `src/auth/` with controllers, routes, services, and middleware for: user registration, login (issue access + refresh tokens), refresh token rotation, password reset, MFA enroll/verify, and RBAC route guards. Users and tokens stored in PostgreSQL via Prisma. Passwords hashed with Argon2id. MFA via TOTP. All clients use Bearer tokens. HTTPS enforced in production.

## Scope (in / out)

- In: `src/auth/` (controllers, routes, services, middleware), Prisma schema additions (User, RefreshToken, MfaSecret), vitest tests written first.
- Out: email delivery provider (interface only), social login, session cookies, frontend UI.

## Budgets

- proposal.md lines: 48 (max 150)

## Acceptance criteria

- [ ] One behavior, end to end
- [ ] Tests written first (red) for the seam
- [ ] No unrelated refactors bundled

## Approval

- Control plane PR: pending
- Approved by: <owner> at <date>
