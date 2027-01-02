objectives:

- Apply change structured-logging-winston-20270102 (replace console.* with winston structured logging) per design.md — APPLY COMPLETE

blockers:
- none

progress:
- Propose stage complete: proposal.md (40/150), spec.md (31), design.md (52/250), tasks.md — under openspec/changes/structured-logging-winston-20270102/
- TG0: Add winston + winston-daily-rotate-file deps, implement Logger.create() — committed (ff8f4fe, a9afa34)
- TG1: Logger.createNull() tests, replace console.error in app.ts error handler, rate-limit fail-open, console.log in index.ts startup — committed (34dba52, 2f289b5, 02447b7, c9469e7)
- TG2: Resilience try/catch + console-only fallback, file rotation config — committed (6e7a782)
- TG3: Strengthened tests (file content checks, createLogMessage extraction), updated stryker config (excluded prisma.ts) — committed (8fee7b0, 2727272, befc018, 6a0d63a)
- habit-hooks: clean ✓
- stryker: 80.31% >= 80% ✓
- vitest: 385/385 green ✓
- tsc: no new errors ✓

pending:
- Deploy gate 3.4: human integrates and deploys TG3 to prod

last updated: 2027-01-02
