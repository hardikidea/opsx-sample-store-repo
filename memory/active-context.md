objectives:

- Apply change structured-logging-winston-20270102 (replace console.* with winston structured logging) per design.md — IN PROGRESS (TG0)

blockers:
- none

progress:
- Propose stage complete: proposal.md (40/150), spec.md (31), design.md (52/250), tasks.md — all under openspec/changes/structured-logging-winston-20270102/
- Previous change (database-migrations-mysql-20270102) archived, merged to main

pending:
- TG0: Add dependencies + Logger create (TDD)
- TG1: Logger.createNull + call-site replacement (TDD)
- TG2: Resilience + file rotation config
- TG3: Validation gate (habit-hooks, stryker >= 80%, vitest green, deploy gate)

last updated: 2027-01-02
