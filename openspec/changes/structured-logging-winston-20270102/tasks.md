# Tasks: Structured logging — replace console.* with winston

## Status
planned

## Source
- design.md: openspec/changes/structured-logging-winston-20270102/design.md

Acceptance criteria (one automated test per criterion):

- [ ] AC1: `Logger.create()` returns a winston logger writing to console + rotating file — Verify: vitest `logger.create` passes
- [ ] AC2: `Logger.createNull()` returns a no-op logger that never throws — Verify: vitest `logger.createNull` passes
- [ ] AC3: Express error handler logs via `logger.error` instead of `console.error` — Verify: vitest `app.error-handler` passes
- [ ] AC4: Rate-limit Redis fail-open logs via `logger.error` instead of `console.error` — Verify: vitest `rate-limit.redis-error` passes
- [ ] AC5: Startup logs via `logger.info` instead of `console.log` — Verify: vitest `index.startup-log` passes
- [ ] AC6: mutation score >= 80% on design.md targets — Verify: stryker report >= 80%
- [ ] AC7: habit-hooks clean on backend/src/infrastructure/ — Verify: habit-hooks check

## TG0 — Add dependencies + Logger create (TDD red first)
- [ ] 0.1 Add `winston` and `winston-daily-rotate-file` to backend/package.json — Verify: `npm install` succeeds, imports resolve — prerequisite: none
- [ ] 0.2 Write failing test: `Logger.create()` returns logger with error/warn/info methods — Verify: red, vitest `logger.create` — prerequisite: 0.1
- [ ] 0.3 Implement `Logger.create()` (winston console + daily-rotate-file) — Verify: green, vitest `logger.create` — prerequisite: 0.2
- [ ] 0.4 Deploy gate: human integrates and deploys TG0 to dev. Do not start TG1.

## TG1 — Logger.createNull + call-site replacement (TDD red first)
- [ ] 1.1 Write failing test: `Logger.createNull()` no-op methods never throw — Verify: red, vitest `logger.createNull` — prerequisite: 0.3
- [ ] 1.2 Implement `Logger.createNull()` (embedded no-op stub in production code) — Verify: green, vitest `logger.createNull` — prerequisite: 1.1
- [ ] 1.3 Write failing test: Express error handler uses `logger.error`, not `console.error` — Verify: red, vitest `app.error-handler` — prerequisite: 1.2
- [ ] 1.4 Replace `console.error` in `app.ts` with `logger.error` — Verify: green, vitest `app.error-handler` — prerequisite: 1.3
- [ ] 1.5 Write failing test: rate-limit fail-open uses `logger.error`, not `console.error` — Verify: red, vitest `rate-limit.redis-error` — prerequisite: 1.4
- [ ] 1.6 Replace `console.error` in `rate-limit.ts` with `logger.error` — Verify: green, vitest `rate-limit.redis-error` — prerequisite: 1.5
- [ ] 1.7 Write failing test: startup uses `logger.info`, not `console.log` — Verify: red, vitest `index.startup-log` — prerequisite: 1.6
- [ ] 1.8 Replace `console.log` in `index.ts` with `logger.info` — Verify: green, vitest `index.startup-log` — prerequisite: 1.7

## TG2 — Resilience + file rotation config
- [ ] 2.1 Write failing test: logger never throws when file transport fails, falls back to console — Verify: red, vitest `logger.resilience` — prerequisite: 1.8
- [ ] 2.2 Implement try/catch around logger calls + console-only fallback — Verify: green, vitest `logger.resilience` — prerequisite: 2.1
- [ ] 2.3 Configure `logs/app.log` rotation (maxSize 20m, maxFiles 14d) — Verify: log file rotates under size limit — prerequisite: 2.2

## TG3 — Validation gate (deploy gate 3)
- [ ] 3.1 habit-hooks clean on backend/src/infrastructure/
- [ ] 3.2 stryker mutation score >= 80% on design.md targets (Logger.create, createNull, app error handler, rate-limit catch, index startup)
- [ ] 3.3 All vitest tests green (backend/npm test)
- [ ] 3.4 Deploy gate: human integrates and deploys TG3 to prod

## Merge to main
- All TG commits pushed to origin/master (main); habit-hooks clean; snooze.json {}
