# Design: Database migrations — migration tooling for MySQL

## Status
designed

## Source
- spec.md: openspec/changes/database-migrations-mysql-20270102/spec.md

## Data & integrations
- Persistence: MySQL 8.4 via docker-compose (`opsx-mysql`, `MYSQL_DATABASE=opsx` auto-created).
- ORM: Prisma 5.22.0 (`@prisma/client`), existing `backend/prisma/schema.prisma` RBAC data model.
- External: none (local DB only; no cloud migration tooling).

## Existing files/patterns (codebase context)
- `backend/prisma/schema.prisma` — RBAC models (User, Role, Permission, RolePermission, UserRole, UserPermission); provider mysql; url from env DATABASE_URL.
- `backend/src/auth/__tests__/prisma-schema.test.ts` — runs `prisma validate` against the schema.
- `backend/package.json` — `prisma` devDependency present; no `prisma` scripts (`migrate`, `generate`, `db push`).
- `backend/prisma/migrations/` — does not exist.
- `Dockerfile.backend` — builds backend image; no prisma generate step.
- `docker-compose.yml` — mysql:8.4 service, `depends_on: service_healthy` only (connection readiness, not migration readiness).

## Technical approach
- Stack: Prisma migrate CLI, MySQL 8.4, vitest + supertest, stryker mutation testing.
- Migration storage: Prisma `_prisma_migrations` table (single row per migration, hash-verified, locked during apply).
- Initial migration `20270102000000_init_rbac_schema` captures current `schema.prisma` state.
- Startup order: `prisma migrate deploy` → `seedDefaults()` → HTTP server listen. Fail fast (process.exit non-zero) if migrate throws.
- Rollback: `prisma migrate rollback` reverts the last migration; seed is not auto-rolled back (idempotent by design).
- `prisma generate` at Docker build time (`RUN npx prisma generate` in Dockerfile.backend).
- Same `migrate deploy` command in dev, staging, production.
- e2e and CI: run migrate + seed against a dedicated test database before tests.

## Mutation tests (red)
Runner: stryker (backend/stryker.conf.mjs)
Threshold: 80% mutants killed
Status: RED — mutation tests not yet written (this design.md target)
Targets:
- MigrationRunner.runMigrations (applies pending, throws MigrationError on failure)
- MigrationRunner.rollbackMigration (reverts last, throws when none)
- SeedRunner.seedDefaults (idempotent upserts admin/user/viewer)
- DatabaseBootstrap.bootstrap (migrate→seed→server; exit non-zero on migrate failure)

## Risks, migration & rollback
- Risks: concurrent backend startups racing on migration lock; seed duplication without upsert; fresh env missing `opsx` database; stale Prisma Client if image not rebuilt after schema change.
- Migration: initial migration creates all RBAC tables; seed inserts default roles/permissions; no existing user data affected.
- Rollback: `prisma migrate rollback` reverts the migration; fix-forward via a new migration for production.

## ui-ux-pro-max
- Applies: no — backend migration tooling only, no rendered UI pages.
- ui-ux-pro-max: not required.

## Links
- apply: openspec/changes/database-migrations-mysql-20270102/ (pending)
