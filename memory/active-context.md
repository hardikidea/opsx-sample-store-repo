objectives:
- Add OpenAPI 3.1 YAML contract documenting all backend endpoints per change openapi-contract-20270102 — APPLY IN PROGRESS (TG0 green), awaiting human deploy gate 0.4

blockers:
- none

progress:
- Previous change structured-logging-winston-20270102 archived (cb6b256)
- Previous change structured-error-handling-20270102 archived (edd18c3)
- Propose stage complete for openapi-contract-20270102: proposal.md (33/150), spec.md (61), design.md (41/250), tasks.md, change.json — committed 798d835
- TG0 applied: openapi.yaml written + backend/src/__tests__/openapi.contract.test.ts (31 tests, all green); full backend suite 426/426
- Spec matches routes.ts (authRouter mounted at /auth -> /auth/rbac/... paths) and app-error.ts (400/401/403/404/409/500 shared error components)

pending:
- TG0 deploy gate 0.4: human integrates and deploys TG0 to dev. Do not start TG1.
- TG1 (validation gate): habit-hooks placeholder errors out (not clean, pre-approved gap); mutation N/A (static YAML)

last updated: 2027-01-02
