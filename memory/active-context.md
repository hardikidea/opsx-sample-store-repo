objectives:
- Add React auth context + useAuth() hook replacing AuthState prop-drilling (frontend-auth-context-20270102) — APPLY STAGE COMMITTED

blockers:
- none

progress:
- Previous change openapi-contract-20270102 archived (1f22aff)
- Propose stage complete for frontend-auth-context-20270102: committed 1d60525
- TG0 applied (6f1a06b + dd08b62): AuthProvider + useAuth hook + AuthProvider wired in main.tsx; 68/68 vitest green
- Apply complete: d601daa commits all implementation (auth-context.tsx, main.tsx, router.tsx, LoginPage.tsx + tests); auth-context.test.tsx 3/3 green; LoginPage.test.tsx 2/2 green
- snooze.json {} on main

pending:
- Deploy gate 0.4: human integrates and deploys TG0 to dev. Do not start TG1 until confirmed.
- After deploy: TG1 router/RequireAuth from context; TG2 pages via useAuth(); TG3 validation gate.

last updated: 2027-01-02
