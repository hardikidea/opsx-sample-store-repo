# Tasks: Structured error handling — beyond generic 500 catch-all

## Status: in progress — TG3 applied (commit f93dfa4), TG3 deploy gate awaiting human

## Source
- design.md: openspec/changes/structured-error-handling-20270102/design.md

## Merge to main
- none yet

## TG0 — Backend error classes + error handler (applied)
- [x] 0.1 Write failing test: AppError subclasses expose fixed statusCode/code — commit 135a963
- [x] 0.2 Implement backend/src/errors/app-error.ts — commit 135a963
- [x] 0.3 Write failing test: errorHandler maps AppError → 4xx + warn, unexpected → 500 sanitized + error, no stack leak — commit 5395a7a
- [x] 0.4 Implement errorHandler(logger) in app.ts — commit 5395a7a
- [ ] 0.5 Deploy gate: human integrates and deploys TG0 to dev. Do not start TG1. — awaiting human deploy

## TG1 — Validation middleware + controller migrations (pending)
- [x] 1.1 Write failing test: validation middleware throws ValidationError(details) — commit a4b5606
- [x] 1.2 Update validation middleware to throw ValidationError — commit a4b5606
- [x] 1.3 Write failing test: controller throws ConflictError/NotFoundError/UnauthorizedError — commit 13a727c
- [x] 1.4 Migrate controllers (auth duplicate→Conflict, missing→NotFound, bad creds→Unauthorized, rbac/mfa known failures) — commit 13a727c
- [ ] 1.5 Deploy gate: human integrates and deploys TG1 to dev. Do not start TG2. — awaiting human deploy

## TG2 — Frontend ApiError.code + formatApiError (pending)
- [x] 2.1 Write failing test: ApiError carries code; formatApiError prefers code, returns details for 400 — commit d1bc974
- [x] 2.2 Implement ApiError.code + formatApiError code-preference + details — commit d1bc974
- [x] 2.3 Wire useLoginScreen/useRolesScreen to render per-field details — commit f760bed
- [ ] 2.4 Deploy gate: human integrates and deploys TG2 to dev. Do not start TG3. — awaiting human deploy

## TG3 — Frontend error boundary + unhandledRejection (pending)
- [x] 3.1 Write failing test: top-level error boundary catches render errors and shows reload fallback — commit 6d6f816
- [x] 3.2 Implement error boundary + unhandledRejection handler — commit 6d6f816
- [x] 3.3 Mount error boundary at app root; register unhandledRejection handler — commit f93dfa4
- [ ] 3.4 Deploy gate: human integrates and deploys TG3 to dev. Do not start TG4. — awaiting human deploy

## TG4 — Validation gate (pending)
- [ ] 4.1 habit-hooks clean on backend/src/errors/ and frontend error boundary — pending
- [ ] 4.2 stryker mutation score >= 80% on design.md targets — pending
- [ ] 4.3 All vitest tests green (backend npm test, frontend npm test) — pending
- [ ] 4.4 Deploy gate: human integrates and deploys TG4 to prod — awaiting human deploy

## Last applied commit
- f93dfa4 apply TG3.3: mount error boundary at app root (green)
