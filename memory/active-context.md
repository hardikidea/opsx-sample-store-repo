objectives:

- Apply change frontend-rbac-20270102 (frontend RBAC domain layer) per design.md — COMPLETE

blockers:

- none

progress:

- All apply gates passed for frontend-rbac-20270102:
  - TDD red/green/refactor across all behaviors (Bearer header, omit header, 401 refresh+retry, dedupe, refresh-failure clears+navigates, login/logout tokens, auth guard redirect, all page CRUD with 400/409/404/500 discrimination)
  - Refactor: Model -> ViewModel -> View (architecture skill); Nullables create()/createNull() (nullables skill)
  - 49 vitest tests pass (11 files); tsc --noEmit clean (only pre-existing infra/clock.ts out of slice)
  - habit-hooks check clean; snooze.json {}
  - stryker mutation gate: all design.md targets >=80% (client.ts 80%, storage.ts 100%, auth-state.ts 87.5%, router.tsx 94.44%, RolesPage.tsx 80%, UserManagementPage.tsx 100%)
  - Committed: feat: frontend RBAC domain layer with Bearer auth, router guard, and RBAC pages

pending:

- /opsx-flux-archive to finish the change cycle

last updated: 2027-01-02
