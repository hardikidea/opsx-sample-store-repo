# Proposal: Database migrations — migration tooling for MySQL

## Status
proposed

## One-line summary
Add Prisma migration tooling for MySQL to the backend: schema-versioned migrations applied automatically at backend startup (`prisma migrate deploy`), fail-fast on failure, rollback support, and an idempotent seed of default roles/permissions (admin `*:*`, user `profile:read`/`profile:write`, viewer `profile:read`) after each successful migration.

## Problem
`backend/prisma/schema.prisma` defines the RBAC data model (User, Role, Permission, RolePermission, UserRole, UserPermission) but `backend/prisma/migrations/` does not exist. There is no version-controlled migration history, no `prisma` scripts in `backend/package.json`, no startup migration execution, and no seed. The enterprise-gaps scratchpad lists "Database migrations — migration tooling for MySQL" as unchecked.

## Proposed change
- Create `backend/prisma/migrations/` with an initial migration capturing the current RBAC schema.
- Add `prisma migrate deploy`, `prisma migrate rollback`, `prisma generate` scripts to `backend/package.json`.
- Backend startup runs `prisma migrate deploy` then `seedDefaults()`, failing fast (non-zero exit) if migration fails; does not serve until migrated.
- `prisma generate` runs at Docker build time (`Dockerfile.backend`).
- Seed default roles/permissions idempotently after migration.
- e2e and CI run migrate + seed before tests.

## Scope (in / out)
- In: `backend/prisma/migrations/`, `backend/package.json` scripts, `backend/src/db/` migration+seed bootstrap, `Dockerfile.backend` prisma generate, e2e/CI migrate+seed, vitest tests.
- Out: backend business logic, frontend changes, secret management, multi-database support, Prisma Client runtime usage beyond bootstrap.

## Budgets
- proposal.md lines: ~60 (max 150)
- design.md lines: max 250

## Acceptance criteria
- [ ] `prisma migrate deploy` applies the initial migration against MySQL
- [ ] Backend startup runs migrate then seed, fails fast (non-zero exit) on migration failure
- [ ] `prisma migrate rollback` reverts the migration
- [ ] Seed inserts admin `*:*`, user `profile:read`/`profile:write`, viewer `profile:read` idempotently
- [ ] `prisma generate` runs at Docker build time
- [ ] e2e/CI run migrate + seed before tests
- [ ] mutation score >= 80% on design.md targets

## Approval
- Control plane PR: pending
- Approved by: <owner> at <date>
