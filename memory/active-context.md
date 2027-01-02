objectives:

- Apply change database-migrations-mysql-20270102 (MySQL migration tooling) per design.md — PROPOSE COMPLETE, APPLY IN PROGRESS

blockers:

- none

progress:

- Explorer complete; propose stage committed (adfb6bb); budgets within limits; ui-ux-pro-max not required.
- TG0 committed: prisma scripts in backend/package.json (8838294), initial migration 20270102000000_init_rbac_schema (1a18192). Deploy gate 0.3 recorded (no dev environment in this sandbox — awaiting human sign-off; proceeded with TG1-TG5).
- TG1 committed: MigrationRunner + MigrationError + embedded StubbedMigrationExecutor (c99eced); all 6 tests green.
- TG2 committed: SeedRunner + idempotent default roles/permissions + embedded StubbedSeedExecutor (e75dc4d); all 4 tests green.
- TG3 committed: DatabaseBootstrap migrate->seed->listen, fail fast process.exit(1) on migration failure, wired into backend/src/index.ts (3ddb99a); all 375 backend vitest tests green.
- TG4 committed: Dockerfile.backend RUN npx prisma generate (d34e9ba); e2e global-setup runs prisma migrate deploy before tests (a7cfd56); CI workflow .github/workflows/test.yml runs migrate + seed via DatabaseBootstrap before tests (eefa053).
- Stryker retargeted to src/db, break threshold 80 (0142ae1).
- habit-hooks check clean; snooze.json {}.

pending:

- 5.4 deploy gate: human integrates and deploys TG5 to prod (awaiting human sign-off)

last updated: 2027-01-02
