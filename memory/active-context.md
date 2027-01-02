objectives:

- Apply change frontend-rbac-20270102 (frontend RBAC domain layer) per design.md
- Reach green bar per behavior (TDD), habit-hooks clean, stryker >= 80% on design.md targets, all vitest green, commit

blockers:

- stryker mutation gate FAILING on design targets: client.ts 76.84%, UserManagementPage.tsx 66.67% (need >=80% each). storage.ts now 100%, router.tsx now 94.44%, auth-state.ts 87.50%, RolesPage.tsx 80.00%.

progress:

- input-validation-20270101 applied + archived
- TG0.1 react-router-dom installed; TG0.2 storage.ts + test (100% stryker)
- TG1 client.ts + test (76.84%, need +): Bearer, omit, 401 retry, dedupe, refresh-failure-clear, 409/400 status, patch/delete bearer, refresh-401, refresh-no-accessToken
- TG2 auth-state + router + guard: auth-state.ts 87.50%, router.tsx 94.44%
- TG3/TG4 pages + models + viewModels; RolesPage.tsx 80.00%, UserManagementPage.tsx 66.67% (need +)
- Refactor: Model -> ViewModel -> View (architecture skill); Nullables create()/createNull() (nullables skill); storage narrowed to TokenStore interface (100%)
- tsc --noEmit clean (only pre-existing infra/clock.ts); habit-hooks clean; snooze.json {}

pending:

- Add tests to push client.ts >=80% (retry-also-401 path) and UserManagementPage.tsx >=80% (get-roles/get-permissions failure catch paths)
- Re-run stryker; verify all design targets >=80%
- habit-hooks check; commit feat: prefix
- Handoff: "Apply complete. Implementation committed. Type /opsx-flux-archive to finish."

last updated: 2027-01-02
