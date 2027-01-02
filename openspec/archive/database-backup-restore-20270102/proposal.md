# Proposal: Database backup/restore — MySQL + Redis backup strategy

## Status

proposed

## One-line summary

Add scheduled + on-demand database backup and restore for both the MySQL app database (via `mysqlpump`) and the Redis cache (via `BGSAVE` + RDB copy), run as a separate cron job / CI, encrypted at rest, with GFS retention and test-restore verification to temp databases.

## Problem

The backend runs MySQL 8.4 (`DATABASE_URL` / Prisma RBAC model) and Redis 7 (caching layer from the archived redis-integration cycle) with no backup/restore capability. Data loss (corruption, accidental deletion, instance failure) is unrecoverable. The enterprise-gaps scratchpad lists "database backup strategy" as unchecked.

## Proposed change

One vertical slice: a backend CLI command (`db:backup` / `db:restore`) reused by cron (scheduled) and CI (on-demand), plus an optional async on-demand HTTP endpoint.

- MySQL: `mysqlpump` logical dump to local disk / mounted volume; test-restore to temp MySQL.
- Redis: `BGSAVE` + copy `dump.rdb` from `redis_data` volume; test-restore to temp Redis.
- Encryption at rest via a key stored in AWS Secrets Manager (existing `SecretProvider`/`StartupLoader` pattern).
- GFS retention (daily/weekly/monthly) prunes old artifacts.
- RPO = last `mysqlpump` dump (no binlog-based PITR).
- Nullables pattern: every infrastructure wrapper exposes `create()`/`createNull()`, embedded stubs in production code, no `vi.mock`/test-file stubs.
- Add `BACKUP_*` env to `.env.example` and docker-compose.

## Scope (in / out)

- In: `db:backup`/`db:restore` CLI, `mysqlpump`+BGSAVE implementation, encryption at rest, local-disk destination, GFS retention, temp-DB restore verification, docker-compose test profile, cron/CI wiring, optional async HTTP endpoint, vitest tests.
- Out: per-route caching, binlog-based PITR, S3/network-mount destinations, multi-database support, fail-closed mode, live-Redis integration tests, UI dashboards.

## Budgets

- proposal.md lines: ~90 (max 150)
- design.md lines: max 250

## Acceptance criteria

- [ ] `db:backup` produces a restorable MySQL dump and Redis RDB copy to local disk
- [ ] `db:restore` restores MySQL dump + Redis RDB to a temp database and verifies state
- [ ] Backup artifacts encrypted at rest; decryptable via Secrets Manager key
- [ ] GFS retention prunes old artifacts (daily/weekly/monthly tiers)
- [ ] Cron (scheduled) and CI (on-demand) triggers both run `db:backup`
- [ ] Fail-open: backup never crashes the backend on store outage
- [ ] tsc + eslint + habit-hooks clean on changed files
- [ ] mutation score >= 80% on design.md targets

## Approval

- Control plane PR: pending
- Approved by: <owner> at <date>
