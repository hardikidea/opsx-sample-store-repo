objectives:

- Apply change database-migrations-mysql-20270102 (MySQL migration tooling) per design.md — APPLY COMPLETE, ARCHIVED

blockers:

- none

progress:

- Propose stage committed (adfb6bb); budgets within limits (proposal 39/150, design 52/250); ui-ux-pro-max not required.
- TG0-TG4 all committed and green; TG5 validation gate passed (habit-hooks clean, stryker 92.13% >= 80%, 375/375 vitest).
- All 11 apply commits merged to origin/master (main) via push (92f88bf).
- Change artifacts archived: openspec/changes/ -> openspec/archive/database-migrations-mysql-20270102/ (commit 7de532b, with change.json).
- openspec validate --all --strict clean.
- Local e2e validation: migrate + seed ran against real MySQL 8.4; seed data matches AC4 (admin *:*, user profile:read/write, viewer profile:read; 4 links).

pending:

- none

last updated: 2027-01-02
