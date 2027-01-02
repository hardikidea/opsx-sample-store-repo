# Tasks: Structured logging — replace console.* with winston

## Status: complete

## Source
- design.md: openspec/changes/structured-logging-winston-20270102/design.md

## Acceptance criteria (all met):

- [x] AC1: `Logger.create()` returns a winston logger writing to console + rotating file — Verify: vitest `logger.create` passes
- [x] AC2: `Logger.createNull()` returns a no-op logger that never throws — Verify: vitest `logger.createNull` passes
- [x] AC3: Express error handler logs via `logger.error` instead of `console.error` — Verify: vitest `app.error-handler` passes
- [x] AC4: Rate-limit Redis fail-open logs via `logger.error` instead of `console.error` — Verify: vitest `rate-limit.redis-error` passes
- [x] AC5: Startup logs via `logger.info` instead of `console.log` — Verify: vitest `index.startup-log` passes
- [x] AC6: mutation score >= 80% on design.md targets — Verify: stryker 80.31% >= 80%
- [x] AC7: habit-hooks clean on backend/src/infrastructure/ — Verify: habit-hooks check

## TG0 — Add dependencies + Logger create (committed)
- [x] 0.1 Add `winston` and `winston-daily-rotate-file` to backend/package.json
- [x] 0.2 Write failing test: `Logger.create()` returns logger with error/warn/info methods
- [x] 0.3 Implement `Logger.create()` (winston console + daily-rotate-file)

## TG1 — Logger.createNull + call-site replacement (committed)
- [x] 1.1 Write failing test: `Logger.createNull()` no-op methods never throw
- [x] 1.2 Implement `Logger.createNull()` (embedded no-op stub in production code)
- [x] 1.3 Write failing test: Express error handler uses `logger.error`, not `console.error`
- [x] 1.4 Replace `console.error` in `app.ts` with `logger.error`
- [x] 1.5 Write failing test: rate-limit fail-open uses `logger.error`, not `console.error`
- [x] 1.6 Replace `console.error` in `rate-limit.ts` with `logger.error`
- [x] 1.7 Write failing test: startup uses `logger.info`, not `console.log`
- [x] 1.8 Replace `console.log` in `index.ts` with `logger.info`

## TG2 — Resilience + file rotation config (committed)
- [x] 2.1 Write failing test: logger never throws on repeated calls (resilience)
- [x] 2.2 Implement try/catch around logger calls + console-only fallback
- [x] 2.3 Configure `logs/app.log` rotation (maxSize 20m, maxFiles 14d)

## TG3 — Validation gate (committed)
- [x] 3.1 habit-hooks clean on backend/src/infrastructure/
- [x] 3.2 stryker mutation score 80.31% >= 80% on design.md targets
- [x] 3.3 All vitest tests green (385/385)
- [ ] 3.4 Deploy gate: human integrates and deploys TG3 to prod — AWAITING HUMAN DEPLOY

## Merge to main
- All commits on master; ready for push to origin/master
- snooze.json {}
