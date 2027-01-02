# Tasks: Database migrations — migration tooling for MySQL

## Status
planned

## Source
- design.md: openspec/changes/database-migrations-mysql-20270102/design.md

Acceptance criteria (one automated test per criterion):

- [ ] AC1: `prisma migrate deploy` applies the initial migration against MySQL — Verify: vitest `db.migrate.deploy` passes
- [ ] AC2: Backend startup runs migrate then seed, fails fast (non-zero exit) on migration failure — Verify: vitest `db.bootstrap.fail-fast` passes
- [ ] AC3: `prisma migrate rollback` reverts the migration — Verify: vitest `db.migrate.rollback` passes
- [ ] AC4: Seed inserts admin `*:*`, user `profile:read`/`profile:write`, viewer `profile:read` idempotently — Verify: vitest `db.seed.idempotent` passes
- [ ] AC5: `prisma generate` runs at Docker build time — Verify: Dockerfile.backend has RUN prisma generate; build succeeds
- [ ] AC6: e2e/CI run migrate + seed before tests — Verify: e2e/CI config runs migrate + seed
- [ ] AC7: mutation score >= 80% on design.md targets — Verify: stryker report >= 80%

## TG0 — Prerequisite refactoring (deploy gate 0)
- [ ] 0.1 Add `prisma migrate deploy`, `prisma migrate rollback`, `prisma generate` scripts to backend/package.json — Verify: `npm run prisma -- --version` works — prerequisite: none
- [ ] 0.2 Create `backend/prisma/migrations/20270102000000_init_rbac_schema/migration.sql` capturing current RBAC schema — Verify: `prisma migrate dev` creates tables — prerequisite: 0.1
- [ ] 0.3 Deploy gate: human integrates and deploys TG0 to dev. Do not start TG1.

## TG1 — Migration runner (TDD red first)
- [ ] 1.1 Write failing test: runMigrations applies pending migrations — Verify: red, vitest `db.migrate.deploy` — prerequisite: 0.2
- [ ] 1.2 Implement MigrationRunner.runMigrations — Verify: green, vitest `db.migrate.deploy` — prerequisite: 1.1
- [ ] 1.3 Write failing test: runMigrations throws MigrationError on failure — Verify: red — prerequisite: 1.2
- [ ] 1.4 Implement MigrationError + failure handling — Verify: green — prerequisite: 1.3
- [ ] 1.5 Write failing test: rollbackMigration reverts last migration — Verify: red, vitest `db.migrate.rollback` — prerequisite: 1.4
- [ ] 1.6 Implement MigrationRunner.rollbackMigration — Verify: green — prerequisite: 1.5

## TG2 — Seed runner (TDD red first)
- [ ] 2.1 Write failing test: seedDefaults inserts default roles/permissions — Verify: red, vitest `db.seed.idempotent` — prerequisite: 1.6
- [ ] 2.2 Implement SeedRunner.seedDefaults with idempotent upserts — Verify: green — prerequisite: 2.1
- [ ] 2.3 Write failing test: seedDefaults is idempotent (no duplicates on repeat) — Verify: red — prerequisite: 2.2
- [ ] 2.4 Implement idempotency guard (findFirst/upsert) — Verify: green — prerequisite: 2.3

## TG3 — Startup bootstrap (TDD red first)
- [ ] 3.1 Write failing test: bootstrap runs migrate then seed before server listen — Verify: red, vitest `db.bootstrap.fail-fast` — prerequisite: 2.4
- [ ] 3.2 Implement DatabaseBootstrap.bootstrap (migrate→seed→listen) — Verify: green — prerequisite: 3.1
- [ ] 3.3 Write failing test: bootstrap exits non-zero on migration failure, does not serve — Verify: red — prerequisite: 3.2
- [ ] 3.4 Implement fail-fast exit on migrate failure — Verify: green — prerequisite: 3.3

## TG4 — Build, e2e, CI wiring
- [ ] 4.1 Add `RUN npx prisma generate` to Dockerfile.backend — Verify: backend image builds, Prisma Client generated — prerequisite: 0.1
- [ ] 4.2 Wire e2e to run migrate + seed before tests — Verify: e2e config runs migrate + seed — prerequisite: 3.4
- [ ] 4.3 Wire CI to run migrate + seed before tests — Verify: CI pipeline runs migrate + seed — prerequisite: 3.4

## TG5 — Validation gate (deploy gate 5)
- [ ] 5.1 habit-hooks clean on backend/src/
- [ ] 5.2 stryker mutation score >= 80% on design.md targets (MigrationRunner, SeedRunner, DatabaseBootstrap)
- [ ] 5.3 All vitest tests green (backend/npm test)
- [ ] 5.4 Deploy gate: human integrates and deploys TG5 to prod

## Merge to main
- All TG commits pushed to origin/master (main); habit-hooks clean; snooze.json {}
