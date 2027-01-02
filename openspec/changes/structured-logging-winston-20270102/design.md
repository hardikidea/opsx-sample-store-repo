# Design: Structured logging — replace console.* with winston

## Status
designed

## Source
- spec.md: openspec/changes/structured-logging-winston-20270102/spec.md

## Existing files/patterns (codebase context)
- `backend/src/app.ts:34` — Express error handler uses `console.error(err)`.
- `backend/src/middleware/rate-limit.ts:79` — Redis fail-open catch uses `console.error("rate limiter redis error:", error)`.
- `backend/src/index.ts:23` — startup uses `console.log("backend listening on ...")`.
- `backend/src/infrastructure/redis.ts` — `RedisClient.create()`/`createNull()` Nullables pattern with embedded `StubbedRedis` in production code.
- `backend/package.json` — Express 5, TypeScript, vitest, stryker; no winston dependency.
- No existing logger abstraction anywhere in the repo.

## Data & integrations
- Persistence: none (logging only; rotating file under `logs/`).
- External: none (local console + local file only; no remote log shipping).
- Transports: winston Console + winston-daily-rotate-file.

## Technical approach
- Stack: winston (JSON-ish leveled output), winston-daily-rotate-file, vitest + supertest, stryker mutation testing.
- `backend/src/infrastructure/logger.ts`: `Logger` class with static `create()` (builds winston instance: Console transport for stdout/stderr + DailyRotateFile transport to `logs/app.log`, maxSize 20m, maxFiles 14d) and `createNull()` (no-op stub). Methods `error`/`warn`/`info` accept `(message, ...meta)`.
- All logger call sites wrapped so logging never throws in the request path; original error/behavior preserved on logger failure.
- Startup order unchanged: logger created at module/init time; `index.ts` calls `logger.info` instead of `console.log`.
- Same logger instance shared across `app.ts` error handler and `rate-limit.ts` fail-open catch via module-level or injected instance.
- File rotation: daily, compressed not required, retain 14 days, max 20 MB per file.
- Logs directory `logs/` created at startup if missing; if creation fails, fall back to console-only.

## Mutation tests (red)
Runner: stryker (backend/stryker.conf.mjs)
Threshold: 80% mutants killed
Status: RED — mutation tests not yet written (this design.md target)
Targets:
- Logger.create (builds console + file transport; falls back to console-only if file dir unavailable)
- Logger.createNull (no-op methods never throw)
- app.ts error handler (logs error via logger.error, returns 500, does not throw from logging)
- rate-limit.ts fail-open catch (logs redis error via logger.error, calls next(), fails open)
- index.ts startup (logs info via logger.info instead of console.log)

## Risks, migration & rollback
- Risks: `logs/` directory not writable in some environments; logger throwing inside error handler masking the original error; file transport I/O adding latency; error object circular serialization failing inside logger.
- Migration: swap `console.error`/`console.log` for `logger.error`/`logger.info` at the three existing call sites; no data migration; no breaking API changes.
- Rollback: revert the three call sites to `console.*` and remove winston dependencies; `logs/` directory can be removed.

## ui-ux-pro-max
- Applies: no — backend logging only, no rendered UI pages.
- ui-ux-pro-max: not required.

## Links
- apply: openspec/changes/structured-logging-winston-20270102/ (pending)
