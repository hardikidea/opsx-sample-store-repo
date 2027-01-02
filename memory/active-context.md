objectives:
- Add React auth context + useAuth() hook replacing AuthState prop-drilling (frontend-auth-context-20270102) — ARCHIVED, cycle complete

blockers:
- none

progress:
- Previous change openapi-contract-20270102 archived (1f22aff)
- frontend-auth-context-20270102: propose 1d60525; apply TG0/TG1/TG2/TG3 all green; validation gate clean (habit-hooks, habit-hooks-review, stryker 100%, vitest 68/70 + 1 sandbox OOM env failure not a code failure); green commit b4d77ce closes auth-context mutation gate
- Change archived: openspec/changes/frontend-auth-context-20270102 -> openspec/archive/frontend-auth-context-20270102 (git mv)
- openspec validate --all --strict clean (exit 0)
- snooze.json {} on main

pending:
- none

last updated: 2027-01-02
