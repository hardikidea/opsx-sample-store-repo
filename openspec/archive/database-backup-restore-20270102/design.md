# Design: Database backup/restore — MySQL + Redis backup strategy

## Status

designed

## Source

- spec.md: openspec/changes/database-backup-restore-20270102/spec.md (approved)

## Implementation boundary

Backend: `backend/src/backup/` (new domain slice — backup-runner, scheduler, encryption, retention), `backend/src/infrastructure/` (new backup executors shelling out to mysqlpump/BGSAVE), `backend/package.json` (new dep if needed), `backend/.env.example` + `docker-compose.yml` (BACKUP_* env + test profile). Boundary between CLI/cron triggers and the two data stores.

## Technical approach

- Stack: Express 5, TypeScript strict, `child_process.execSync` (mysqlpump, BGSAVE via redis-cli), vitest + supertest, stryker for mutation testing
- MySQL backup: `mysqlpump --single-transaction --databases <DB>` → stdout to timestamped `.sql` file on `BACKUP_DEST_DIR`; wrap in try/catch → fail-open
- Redis backup: `redis-cli BGSAVE` then copy `dump.rdb` from `redis_data` volume → timestamped `.rdb` file; wrap in try/catch → fail-open
- Restore: `mysql < dump.sql` to temp MySQL; copy `.rdb` to temp Redis `dir` and restart/load; verify state via assertions
- Encryption: AES-256-GCM via Node `crypto` module; key fetched from AWS Secrets Manager using existing `SecretProvider`/`StartupLoader`
- Retention: GFS — keep latest daily (7), weekly (4), monthly (12); prune older; dry-run mode; never delete latest of each tier
- CLI: `db:backup` / `db:restore` commands, configurable timeout via `BACKUP_*_TIMEOUT_MS`
- Nullables pattern: every wrapper exposes `create()`/`createNull()` with embedded stubs in production code; no `vi.mock`/test-file stubs

## Architecture Decisions

### Decision: mysqlpump over Percona XtraBackup / mysqlpump alternatives

- Benefit: logical dump, simple, matches existing PrismaCliExecutor shell-out pattern; restorable to temp DB
- Trade-off: RPO limited to last dump (no binlog PITR per P1)

### Decision: BGSAVE + copy dump.rdb for Redis

- Benefit: non-blocking fork, consistent snapshot
- Trade-off: brief consistency window during fork (acceptable for cache layer per P5)

### Decision: Secrets Manager for encryption key (P2)

- Benefit: reuses existing `SecretProvider` pattern; secrets out of git
- Trade-off: job needs Secrets Manager read access

### Decision: backend CLI reused by cron + CI (P3)

- Benefit: one code path for scheduled + on-demand; async HTTP endpoint optional
- Trade-off: CLI needs configurable timeout for long-running backups

### Decision: docker-compose test profile for temp DBs (P4)

- Benefit: isolated restore verification; never touches production
- Trade-off: extra container startup in CI

## Domains

| Domain | Existing or New | Notes |
|--------|-----------------|-------|
| backup runner | new | mysqlpump + BGSAVE orchestration |
| backup scheduler | new | cron + CI trigger wiring |
| encryption | new | Secrets Manager key, at-rest encryption |
| retention | new | GFS pruning |
| temp DB provisioning | new | docker-compose test profile |

## Data Flow & Interfaces

```text
cron / CI ──► db:backup CLI ──► BackupRunner.runBackup()
                                            │
                                            ├─ mysqlpump ──► MySQL dump ──► encrypt ──► local disk
                                            │
                                            └─ BGSAVE ──► Redis RDB copy ──► encrypt ──► local disk

on-demand ──► db:restore CLI ──► BackupRunner.runRestore(backupId)
                                            │
                                            ├─ decrypt ──► mysql < dump.sql to temp MySQL ──► verify state
                                            │
                                            └─ decrypt ──► copy .rdb to temp Redis ──► verify state
```

## File Changes

- `backend/src/backup/backup-runner.ts` (new) — runBackup/runRestore orchestration
- `backend/src/backup/backup-scheduler.ts` (new) — cron + on-demand scheduling
- `backend/src/backup/encryption-manager.ts` (new) — encrypt/decrypt via Secrets Manager
- `backend/src/backup/retention-manager.ts` (new) — GFS pruning
- `backend/src/infrastructure/mysql-backup-executor.ts` (new) — mysqlpump shell out, StubbedMysqlExecutor
- `backend/src/infrastructure/redis-backup-executor.ts` (new) — BGSAVE + RDB copy, StubbedRedisExecutor
- `backend/src/__tests__/backup/backup-runner.test.ts` (new) — red first
- `backend/src/__tests__/backup/backup-scheduler.test.ts` (new) — red first
- `backend/src/__tests__/backup/encryption-manager.test.ts` (new) — red first
- `backend/src/__tests__/backup/retention-manager.test.ts` (new) — red first
- `backend/.env.example` (modified) — add BACKUP_* env
- `docker-compose.yml` (modified) — add backup test profile
- `backend/package.json` (modified) — add any new dependency

## Risks, Migration & Rollback

- Risks: mysqlpump lock contention on live DB (mitigate: off-peak, timeout); encryption key loss → unrecoverable backups (mitigate: Secrets Manager + decrypt in verification); temp DB provisioning flaky in CI (mitigate: docker-compose test profile); long-running backup blocks next cron run (mitigate: configurable timeout, lock file)
- Migration: none (no schema changes); set BACKUP_* env + Secrets Manager key in production
- Rollback: remove backup domain, revert docker-compose/.env.example, remove BACKUP_* env

## Mutation testing (scoped to this design.md target)

- Runner: stryker (backend/stryker.conf.mjs)
- Threshold: 80% mutants killed
- Targets: BackupRunner.runBackup, BackupRunner.runRestore, EncryptionManager.encrypt/decrypt, RetentionManager.prune
- Mutants written: NOT YET — RED (pending implementation)
- Result: red (pending) at <date>

## UI/design pages (lazy ui-ux-pro-max)

- Applies: no — backend infrastructure only, no rendered UI pages
- ui-ux-pro-max: not required

## Coaching

- habit-hooks: clean at <date>
- habit-hooks-review (fresh sub-agent): clean at <date>

## Links

- apply: openspec/changes/database-backup-restore-20270102/ (pending)
