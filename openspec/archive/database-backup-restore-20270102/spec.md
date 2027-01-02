# Spec: Database backup/restore — MySQL + Redis backup strategy

## Status

specified

## Source

- proposal.md: openspec/changes/database-backup-restore-20270102/proposal.md (approved)

## Purpose

Define the public contracts and interfaces for database backup/restore over both MySQL (DATABASE_URL / Prisma) and Redis, run via a backend CLI command reused by cron and CI, with encryption at rest, GFS retention, and test-restore verification.

## Requirements

### Requirement: MySQL backup via mysqlpump

The system SHALL run `mysqlpump` against the configured MySQL database (`DATABASE_URL`) and write the logical dump to a timestamped file on local disk / mounted volume.

#### Scenario: Happy path — database dump succeeds

- GIVEN `DATABASE_URL` is configured and MySQL is reachable
- WHEN `db:backup` runs
- THEN a timestamped `.sql` dump is written to `BACKUP_DEST_DIR`; `BackupResult.mysqlDumpPath` is set

### Requirement: Redis backup via BGSAVE

The system SHALL trigger `BGSAVE` against Redis and copy the resulting `dump.rdb` from the `redis_data` volume to a timestamped file on local disk / mounted volume.

#### Scenario: Happy path — Redis snapshot succeeds

- GIVEN Redis is reachable and `redis_data` volume is mounted
- WHEN `db:backup` runs
- THEN a timestamped `.rdb` copy is written to `BACKUP_DEST_DIR`; `BackupResult.redisDumpPath` is set

### Requirement: Restore to temp database

The system SHALL restore a MySQL dump and Redis RDB into separate temp databases and verify restored state (assert state, not interaction).

#### Scenario: Happy path — restore verifies state

- GIVEN a valid encrypted backup artifact
- WHEN `db:restore <backupId>` runs
- THEN MySQL dump is loaded into a temp MySQL and Redis RDB into a temp Redis; `RestoreResult.mysqlVerified` and `redisVerified` are true

### Requirement: Encryption at rest

The system SHALL encrypt backup artifacts at rest using a key stored in AWS Secrets Manager (existing `SecretProvider`/`StartupLoader` pattern).

### Requirement: GFS retention

The system SHALL prune old backup artifacts per GFS tiers (daily/weekly/monthly), never deleting the latest of each tier.

### Requirement: CLI + cron/CI triggers

The system SHALL expose `db:backup` and `db:restore` as backend CLI commands, invoked by cron (scheduled) and CI (on-demand), with configurable execution timeout.

### Requirement: Fail-open

The system SHALL never crash the backend on backup/store outage; backup errors are logged and reported.

## Contracts / interfaces

- `BackupRunner.runBackup(): Promise<BackupResult>` — runs mysqlpump + BGSAVE, writes encrypted artifacts, returns result
- `BackupRunner.runRestore(backupId): Promise<RestoreResult>` — restores to temp DBs, verifies state
- `BackupResult { mysqlDumpPath: string, redisDumpPath: string, encrypted: boolean, sizeBytes: number, createdAt: string }`
- `RestoreResult { mysqlVerified: boolean, redisVerified: boolean, verifiedAt: string }`
- `BackupScheduler.schedule(cronExpression): Promise<void>` — registers scheduled backup
- `BackupScheduler.runOnDemand(): Promise<BackupResult>` — manual trigger
- `EncryptionManager.encrypt(plaintext): Promise<ciphertext>` / `decrypt(ciphertext): Promise<plaintext>` — key from Secrets Manager
- `RetentionManager.prune(gfsPolicy): Promise<PrunedResult>` — deletes old artifacts per GFS tiers
- Env: `BACKUP_DEST_DIR`, `BACKUP_ENCRYPTION_KEY_SECRET_ID`, `BACKUP_MYSQL_DUMP_TIMEOUT_MS`, `BACKUP_REDIS_TIMEOUT_MS`
- Fail-open: backup wraps store access in try/catch → logs error, does not crash backend

## Out of scope

- binlog-based PITR (RPO = last dump)
- S3 / network-mount / docker-volume destinations
- Per-route caching, cache invalidation strategies
- Multi-database support, fail-closed startup mode
- Live-Redis integration tests, UI dashboards

## Links

- design.md: openspec/changes/database-backup-restore-20270102/design.md (pending)
