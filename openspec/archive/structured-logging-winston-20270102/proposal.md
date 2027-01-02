# Proposal: Structured logging — replace console.* with winston

## Status
proposed

## One-line summary
Replace every `console.*` call in the backend (2 × `console.error`, 1 × `console.log`) with structured logging via winston, writing to both console and a rotating file, through a Nullables-style `Logger` abstraction (`create()`/`createNull()`).

## Problem
`backend/src/app.ts:34` logs `console.error(err)` in the Express error handler. `backend/src/middleware/rate-limit.ts:79` logs `console.error("rate limiter redis error:", error)` on the Redis fail-open path. `backend/src/index.ts:23` logs `console.log` on startup. None of this is structured, leveled, or persisted to a file. The enterprise-gaps scratchpad lists "Structured logging — replace `console.error`" as unchecked under Backend/API.

## Proposed change
- Add `winston` and `winston-daily-rotate-file` to `backend/package.json` dependencies.
- Create `backend/src/infrastructure/logger.ts` exporting a `Logger` class with static `create()` and `createNull()` factories and leveled methods (`error`, `warn`, `info`), following the existing `RedisClient.create()`/`createNull()` Nullables pattern.
- Configure winston with a console transport and a daily-rotate-file transport writing `logs/app.log` (maxSize 20m, maxFiles 14d).
- Replace `console.error` in `app.ts` error handler with `logger.error`.
- Replace `console.error` in `rate-limit.ts` fail-open catch with `logger.error`.
- Replace `console.log` in `index.ts` startup with `logger.info`.
- Add vitest state-based tests (no `vi.mock`) using `Logger.createNull()`.

## Scope (in / out)
- In: `backend/src/infrastructure/logger.ts`, edits to `app.ts`, `rate-limit.ts`, `index.ts`, `backend/package.json` deps, `logs/` rotation config, vitest tests.
- Out: frontend logging, log aggregation/alerting, distributed tracing, secret redaction, HTTP request logging middleware, log shipping to external services.

## Budgets
- proposal.md lines: ~65 (max 150)
- design.md lines: max 250

## Acceptance criteria
- [ ] AC1: `Logger.create()` returns a winston logger writing to console + rotating file — Verify: vitest `logger.create` passes
- [ ] AC2: `Logger.createNull()` returns a no-op logger that never throws — Verify: vitest `logger.createNull` passes
- [ ] AC3: Express error handler logs via `logger.error` instead of `console.error` — Verify: vitest `app.error-handler` passes
- [ ] AC4: Rate-limit Redis fail-open logs via `logger.error` instead of `console.error` — Verify: vitest `rate-limit.redis-error` passes
- [ ] AC5: Startup logs via `logger.info` instead of `console.log` — Verify: vitest `index.startup-log` passes
- [ ] AC6: mutation score >= 80% on design.md targets — Verify: stryker report >= 80%
- [ ] AC7: habit-hooks clean on backend/src/infrastructure/ — Verify: habit-hooks check

## Approval
- Control plane PR: pending
- Approved by: <owner> at <date>
