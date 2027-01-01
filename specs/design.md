# Design: Authorization / RBAC — role and permission model

## Status

designed

## Source

- spec.md: specs/spec.md (approved)

## Implementation boundary

`src/auth/` (controllers, routes, services, middleware, repositories) plus Prisma schema additions for Role, Permission, RolePermission, UserRole, UserPermission tables. Authz boundary sits between HTTP transport and business logic; permission resolution and middleware guards are seams for TDD and mutation testing.

## Technical approach

- Stack: Express 5, TypeScript strict, Prisma ORM, MySQL, argon2 (existing), jsonwebtoken (existing), vitest + supertest, stryker for mutation testing.
- Data model: many-to-many User↔Role via UserRole; many-to-many Role↔Permission via RolePermission; many-to-many User↔Permission (direct) via UserPermission. Permission key format `resource:action` with optional `:scope`; wildcard `resource:*` matches any action on resource; `admin:*` matches everything.
- JWT: access token carries `sub`, `roles: string[]`, `permissions: string[]`, `mfaVerified?`; resolved at login/refresh/register by aggregating role permissions + direct user permissions.
- Precedence: allow-wins across roles + direct permissions; deny only when no matching allow exists.
- Prisma + MySQL replaces in-memory repositories for roles/permissions/assignments; existing user/token repos stay in-memory unless later migrated.
- HTTPS: app fails to start in production if FORCE_HTTPS not set (unchanged).

## Data Model (Prisma)

```prisma
model Role {
  id            String        @id @default(uuid())
  name          String        @unique
  description   String?
  rolePermissions RolePermission[]
  userRoles     UserRole[]
  createdAt     DateTime      @default(now())
  updatedAt     DateTime      @updatedAt
}

model Permission {
  id             String        @id @default(uuid())
  key            String        @unique
  resource       String
  action         String
  scope          String?
  description    String?
  rolePermissions RolePermission[]
  userPermissions UserPermission[]
  createdAt      DateTime      @default(now())
  updatedAt      DateTime      @updatedAt
}

model RolePermission {
  role        Role     @relation(fields: [roleId], references: [id])
  roleId      String
  permission  Permission @relation(fields: [permissionId], references: [id])
  permissionId String
  @@id([roleId, permissionId])
}

model UserRole {
  user   User   @relation(fields: [userId], references: [id])
  userId String
  role   Role   @relation(fields: [roleId], references: [id])
  roleId String
  @@id([userId, roleId])
}

model UserPermission {
  user        User   @relation(fields: [userId], references: [id])
  userId      String
  permission  Permission @relation(fields: [permissionId], references: [id])
  permissionId String
  @@id([userId, permissionId])
}
```

User model gains `roles Role[]` and `directPermissions UserPermission[]`; the single `role` String field is retained read-only for backward compat during transition.

## Architecture Decisions

### Decision: allow-wins precedence

- Benefit: simple, predictable; a user with any matching allow is authorized
- Trade-off: no explicit deny; a conflicting deny permission is not expressible

### Decision: JWT-embedded roles/permissions

- Benefit: fast authorization, no per-request DB lookup, consistent with existing role claim
- Trade-off: permission changes take effect only after token re-issue (max 8h window)

### Decision: Prisma + MySQL

- Benefit: relational integrity for many-to-many assignments, production-ready
- Trade-off: new dependency and migration; existing in-memory repos replaced for authz entities

## File Changes

- `prisma/schema.prisma` — add Role, Permission, RolePermission, UserRole, UserPermission models; extend User
- `src/auth/repositories/role.repository.ts` — RoleRepository interface
- `src/auth/repositories/permission.repository.ts` — PermissionRepository interface
- `src/auth/repositories/user-role.repository.ts` — UserRoleRepository interface
- `src/auth/repositories/user-permission.repository.ts` — UserPermissionRepository interface
- `src/auth/services/role.service.ts` — role CRUD
- `src/auth/services/permission.service.ts` — permission CRUD
- `src/auth/services/user-role.service.ts` — assign/revoke user roles
- `src/auth/services/user-permission.service.ts` — grant/revoke direct permissions
- `src/auth/services/permission-resolver.service.ts` — resolve roles+permissions for a user
- `src/auth/middleware/requirePermission.ts` — single permission guard
- `src/auth/middleware/requirePermissions.ts` — all-of guard
- `src/auth/middleware/requireAnyPermission.ts` — any-of guard
- `src/auth/middleware/requireRole.ts` — existing, updated for role-based check
- `src/auth/middleware/requireAnyRole.ts` — any-of roles guard
- `src/auth/middleware/requireAllRoles.ts` — all-of roles guard
- `src/auth/controllers/rbac.controller.ts` — role/permission/user-assignment CRUD
- `src/auth/routes.ts` — mount /rbac routes, retrofit /admin and /me
- `src/auth/__tests__/` — vitest tests written first (red)

## Mutation testing (red)

Runner: stryker (backend/stryker.conf.mjs)
Threshold: 80% mutants killed
Status: RED — mutation tests not yet written (this design.md target)
Targets: permission-resolver.service.ts resolve, requirePermission/requirePermissions/requireAnyPermission/requireRole/requireAnyRole/requireAllRoles middleware, role.service.ts/permission.service.ts CRUD, user-role.service.ts/user-permission.service.ts assignments

## Risks, Migration & Rollback

- Risks: JWT staleness up to 8h after permission change; bootstrap needs initial admin; allow-wins precedence may over-grant; resource-scoped matching ambiguity; token size growth with many roles/permissions
- Migration: Prisma migration creates new tables; seed default roles/permissions; no existing user data affected
- Rollback: revert Prisma migration, remove new `src/auth/` authz files, restore single-role requireRole

## UI/design pages (lazy ui-ux-pro-max)

- Applies: no — backend RBAC only, no rendered UI pages in this design.md
- ui-ux-pro-max: not required

## Coaching

- habit-hooks: clean
- habit-hooks-review: pending

## Links

- apply: artifacts/changes/<change-id>/ (pending)
