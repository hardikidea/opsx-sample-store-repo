# Proposal: Authorization / RBAC — role and permission model

## Status

proposed

## One-line summary

Add a role and permission model (RBAC) to the Express backend: multiple roles per user, direct user-level permissions, resource:action/wildcard/resource-scoped permissions, JWT-embedded authorization, six middleware guards, full CRUD management API, Prisma + MySQL data model, and default roles (admin, user, viewer).

## Problem

The backend enforces single-role RBAC only (`User.role` string, `requireRole`). There is no permission model, no fine-grained authorization, no way to grant resource-scoped or wildcard permissions, and no management API for roles, permissions, or user assignments.

## Proposed change

Extend `src/auth/` with role, permission, user-role, and user-permission repositories and services; embed roles and permissions in the JWT at issue time; add six middleware guards (`requirePermission`, `requirePermissions`, `requireAnyPermission`, `requireRole`, `requireAnyRole`, `requireAllRoles`); add a full CRUD management API for roles, permissions, and user assignments; migrate the data store to Prisma + MySQL; retrofit `/admin` and `/me` to the permission model; seed default roles (admin `*:*`, user `profile:read`/`profile:write`, viewer `profile:read`).

## Scope (in / out)

- In: Prisma schema (Role, Permission, RolePermission, UserRole, UserPermission), `src/auth/` services/repositories/middleware/controllers/routes, vitest tests, Prisma migration, default role/permission seed, frontend protected routes + RBAC UI, Terraform MySQL/IAM provisioning.
- Out: email delivery provider, social login, session cookies, frontend beyond RBAC UI.

## Budgets

- proposal.md lines: 48 (max 150)

## Acceptance criteria

- [ ] One behavior, end to end
- [ ] Tests written first (red) for the seam
- [ ] No unrelated refactors bundled

## Approval

- Control plane PR: pending
- Approved by: <owner> at <date>
