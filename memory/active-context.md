objectives:
- Add React auth context + useAuth() hook replacing AuthState prop-drilling (frontend-auth-context-20270102) — APPLY STAGE IN PROGRESS

blockers:
- none

progress:
- Previous change openapi-contract-20270102 archived (1f22aff)
- Propose stage complete for frontend-auth-context-20270102: committed 1d60525
- TG0 applied (6f1a06b + dd08b62): AuthProvider + useAuth hook + AuthProvider wired in main.tsx; 68/68 vitest green
- Apply implementation complete in working tree: auth-context.tsx, auth-context.test.tsx, main.tsx, router.tsx, router.test.tsx, LoginPage.tsx, LoginPage.test.tsx all updated
- Fixed main.tsx type mismatch: createRouter(client) instead of createRouter(client, auth); removed unused createAuthState import/construction
- snooze.json {} on main

pending:
- Run remaining vitest tests (router.test.tsx, LoginPage.test.tsx)
- Run habit-hooks check on frontend/src/
- Run stryker mutation testing on auth-context.tsx (>= 80%)
- Commit all implementation changes
- Deploy gate 0.4: human integrates and deploys TG0 to dev. Do not start TG1 until confirmed.
- After deploy: TG1 router/RequireAuth from context; TG2 pages via useAuth(); TG3 validation gate.

last updated: 2027-01-02
