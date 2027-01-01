# Tasks: Authorization / RBAC — role and permission model

## Status

complete (backend RBAC apply; section 3 frontend/infra out of scope)

## Source

- proposal.md: specs/proposal.md (approved)
- spec.md: specs/spec.md (approved)
- design.md: specs/design.md (approved)

Acceptance criteria (one automated test per criterion):

- [x] AC1: create role returns HTTP 201 with role + permissions — Verify: vitest `rbac.roles.create` passes
- [x] AC2: duplicate role name returns HTTP 409 — Verify: vitest `rbac.roles.duplicate` passes
- [x] AC3: create permission returns HTTP 201 — Verify: vitest `rbac.permissions.create` passes
- [x] AC4: duplicate permission key returns HTTP 409 — Verify: vitest `rbac.permissions.duplicate` passes
- [x] AC5: assign role to user returns HTTP 200, user holds role — Verify: vitest `rbac.user-roles.assign` passes
- [x] AC6: unknown role returns HTTP 404 — Verify: vitest `rbac.user-roles.unknown-role` passes
- [x] AC7: grant direct permission to user returns HTTP 200 — Verify: vitest `rbac.user-permissions.grant` passes
- [x] AC8: JWT carries roles and permissions arrays on login — Verify: vitest `rbac.jwt.carries-roles-permissions` passes
- [x] AC9: requirePermission grants matching permission, denies otherwise — Verify: vitest `rbac.middleware.require-permission` passes
- [x] AC10: requirePermissions (all-of) grants when all present — Verify: vitest `rbac.middleware.require-permissions` passes
- [x] AC11: requireAnyPermission (any-of) grants when one matches — Verify: vitest `rbac.middleware.require-any-permission` passes
- [x] AC12: requireAnyRole grants when any role matches — Verify: vitest `rbac.middleware.require-any-role` passes
- [x] AC13: requireAllRoles grants only when all roles match — Verify: vitest `rbac.middleware.require-all-roles` passes
- [x] AC14: wildcard permission `admin:*` matches all actions — Verify: vitest `rbac.matching.wildcard` passes
- [x] AC15: resource-scoped `orders:read:order-123` matches scoped request — Verify: vitest `rbac.matching.scoped` passes
- [x] AC16: /admin and /me retrofitted to permission model — Verify: vitest `rbac.routes.admin-me` passes
- [x] AC17: default roles seeded (admin `*:*`, user `profile:read`/`profile:write`, viewer `profile:read`) — Verify: vitest `rbac.seed.defaults` passes
- [x] AC18: allow-wins precedence across multiple roles + direct perms — Verify: vitest `rbac.precedence.allow-wins` passes

## 1. Foundation & Data Model

- [x] 1.1 Add Prisma models: Role, Permission, RolePermission, UserRole, UserPermission; extend User — Verify: `prisma migrate dev` creates tables — prerequisite: none
- [x] 1.2 Configure DATABASE_URL and Prisma client — Verify: `tsc --noEmit` passes, Prisma client generates — prerequisite: 1.1
- [x] 1.3 Seed default roles and permissions — Verify: seed script inserts admin/user/viewer roles — prerequisite: 1.2

## 2. RBAC Core (TDD red first)

- [x] 2.1 Write failing tests for role repository + service CRUD — Verify: red — prerequisite: 1.2
- [x] 2.2 Implement role service CRUD — Verify: green — prerequisite: 2.1
- [x] 2.3 Write failing tests for permission repository + service CRUD — Verify: red — prerequisite: 2.2
- [x] 2.4 Implement permission service CRUD — Verify: green — prerequisite: 2.3
- [x] 2.5 Write failing tests for permission resolver (roles + direct perms aggregation) — Verify: red — prerequisite: 2.4
- [x] 2.6 Implement permission resolver — Verify: green — prerequisite: 2.5
- [x] 2.7 Write failing tests for user-role and user-permission assignment services — Verify: red — prerequisite: 2.6
- [x] 2.8 Implement assignment services — Verify: green — prerequisite: 2.7
- [x] 2.9 Write failing tests for all six middleware guards — Verify: red — prerequisite: 2.8
- [x] 2.10 Implement middleware guards — Verify: green — prerequisite: 2.9
- [x] 2.11 Write failing tests for RBAC controllers and /rbac routes — Verify: red — prerequisite: 2.10
- [x] 2.12 Implement RBAC controllers and route wiring — Verify: green — prerequisite: 2.11
- [x] 2.13 Retrofit /admin and /me to permission model — Verify: green — prerequisite: 2.12
- [x] 2.14 Update JWT issuance to embed roles + permissions — Verify: green — prerequisite: 2.13

## 3. Frontend & Infra

- [ ] 3.1 Add frontend protected routes + RBAC UI — Verify: React tests pass — prerequisite: 2.12
- [ ] 3.2 Add Terraform MySQL + IAM provisioning — Verify: `terraform plan` clean — prerequisite: 1.2

## 4. Verification & Gates

- [x] 4.1 Verify all acceptance criteria against implementation — Verify: full vitest suite passes — prerequisite: 2.14, 3.1, 3.2
- [x] 4.2 Run habit-hooks check — Verify: `habit-hooks check` clean — prerequisite: 4.1
- [x] 4.3 Run mutation testing (stryker ≥80%) on design.md targets — Verify: mutants killed at threshold — prerequisite: 4.1
- [x] 4.4 HTTPS production guard verified — Verify: app fails to start without FORCE_HTTPS — prerequisite: 2.14
- [x] 4.5 Commit with semantic-commits prefix — Verify: `git log --oneline -1` shows `feat(rbac):` prefix — prerequisite: 4.3

## Deploy gates

- Prisma migration applied before deploy
- Default roles/permissions seeded
- DATABASE_URL set in production env
- JWT_SECRET set in production env
- FORCE_HTTPS set in production env
- All acceptance criteria tests green
- Mutation testing ≥80%
