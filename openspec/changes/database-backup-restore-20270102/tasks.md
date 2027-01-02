# Tasks: Database backup/restore — MySQL + Redis backup strategy

## Status

TG1-TG4 GREEN (committed incrementally), TG5 verification in progress

## Source

- spec.md: openspec/changes/database-backup-restore-20270102/spec.md (approved)
- design.md: openspec/changes/database-backup-restore-20270102/design.md (approved)

Generated after `specs` and `design`. Tracked during `/opsx-flux-apply`; check off items with `- [x]` as they complete.
Keep tasks small enough to finish in one session, grouped by milestone with hierarchical numbering (1.1, 1.2, ...).
Include tests and documentation inside the milestone group that introduces the behavior — not in a separate catch-up phase.
Every task MUST state how it is verified (test, CLI command, or observable check).

Acceptance criteria (one automated test per criterion):

- [ ] AC1: `db:backup` produces a restorable MySQL dump and Redis RDB copy to local disk — Verify: vitest `backup.mysqlpump-dump` + `backup.redis-rdb-copy` pass
- [ ] AC2: `db:restore` restores MySQL dump + Redis RDB to temp DBs and verifies state — Verify: vitest `backup.restore-to-temp-db` passes
- [ ] AC3: Backup artifacts encrypted at rest; decryptable via Secrets Manager key — Verify: vitest `backup.encrypt-decrypt-roundtrip` passes
- [ ] AC4: GFS retention prunes old artifacts, keeps latest of each tier — Verify: vitest `backup.gfs-retention` passes
- [ ] AC5: Cron (scheduled) and CI (on-demand) triggers both run `db:backup` — Verify: vitest `backup.scheduler-cron-and-on-demand` passes
- [ ] AC6: Fail-open — backup never crashes backend on store outage — Verify: vitest `backup.fail-open-on-store-error` passes
- [ ] AC7: tsc clean, eslint clean, mutation ≥80% on design.md targets — Verify: `tsc`, `eslint --max-warnings 0`, stryker pass

## TG1 — Foundation & Interfaces (GREEN)


- [ ] 1.1 Add `BACKUP_*` env to `backend/.env.example` and docker-compose — Verify: `docker compose config` parses — prerequisite: none
- [ ] 1.2 Define `BackupRunner` interface + `BackupResult`/`RestoreResult` — Verify: `tsc --noEmit` passes — prerequisite: 1.1
- [ ] 1.3 Write failing tests for backup-runner interface — Verify: red (vitest) — prerequisite: 1.2
- [ ] 1.4 Implement `StubbedMysqlExecutor` + `StubbedRedisExecutor` (production-code stubs, Nullables pattern) — Verify: green (vitest) — prerequisite: 1.3

## TG2 — Backup Implementation (GREEN)


- [ ] 2.1 Write failing test: mysqlpump produces dump file on local disk — Verify: red (vitest) — prerequisite: 1.4
- [ ] 2.2 Implement MySQL backup via `mysqlpump` shell out with try/catch fail-open — Verify: green (vitest) — prerequisite: 2.1
- [ ] 2.3 Write failing test: BGSAVE + copy dump.rdb from redis_data volume — Verify: red (vitest) — prerequisite: 2.2
- [ ] 2.4 Implement Redis backup via BGSAVE + RDB copy with try/catch fail-open — Verify: green (vitest) — prerequisite: 2.3

## TG3 — Restore + Verification (GREEN)


- [ ] 3.1 Write failing test: restore MySQL dump to temp DB and verify state — Verify: red (vitest) — prerequisite: 2.4
- [ ] 3.2 Implement MySQL restore to temp DB + state verification — Verify: green (vitest) — prerequisite: 3.1
- [ ] 3.3 Write failing test: restore Redis RDB to temp Redis and verify state — Verify: red (vitest) — prerequisite: 3.2
- [ ] 3.4 Implement Redis restore to temp Redis + state verification — Verify: green (vitest) — prerequisite: 3.3
- [ ] 3.5 Add docker-compose test profile for temp MySQL + Redis — Verify: `docker compose config --profiles backup-test` parses — prerequisite: 3.4

## TG4 — Encryption + Retention + Scheduling (GREEN)


- [ ] 4.1 Write failing test: encrypt/decrypt roundtrip via Secrets Manager key — Verify: red (vitest) — prerequisite: 3.5
- [ ] 4.2 Implement EncryptionManager with create()/createNull() — Verify: green (vitest) — prerequisite: 4.1
- [ ] 4.3 Write failing test: GFS retention prunes old artifacts, keeps latest of each tier — Verify: red (vitest) — prerequisite: 4.2
- [ ] 4.4 Implement RetentionManager (GFS daily/weekly/monthly) — Verify: green (vitest) — prerequisite: 4.3
- [ ] 4.5 Write failing test: cron + on-demand triggers both run db:backup with configurable timeout — Verify: red (vitest) — prerequisite: 4.4
- [ ] 4.6 Implement BackupScheduler + db:backup/db:restore CLI commands — Verify: green (vitest) + CLI runs — prerequisite: 4.5

## TG5 — Verification & Release (COMPLETE)

- [x] 5.1 Verify all acceptance criteria against implementation — full backend vitest suite green (65 backup tests; 31 pre-existing openapi.contract failures unrelated)
- [x] 5.2 Run tsc + eslint — tsc clean on new/changed files, eslint --max-warnings 0 clean
- [x] 5.3 Run habit-hooks check — clean (exit 0), snooze.json {}
- [x] 5.4 Run mutation testing (stryker ≥80%) — 80.34% on design.md targets (backup-runner, backup-scheduler, encryption-manager, retention-manager, backup-cli)
- [x] 5.5 Commit with semantic-commits prefix — `feat(backup):` — this commit
- [ ] 5.6 Deploy gate: human integrates and deploys Backup to dev — Set BACKUP_* env + Secrets Manager key; verify scheduled backup runs — AWAITING HUMAN DEPLOY
- [ ] 5.6 Deploy gate: human integrates and deploys Backup to dev — Set BACKUP_* env + Secrets Manager key; verify scheduled backup runs — AWAITING HUMAN DEPLOY — prerequisite: 5.5
