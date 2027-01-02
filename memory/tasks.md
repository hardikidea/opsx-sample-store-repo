# Tasks: Structured error handling — beyond generic 500 catch-all

## Status: complete — archived

## Source
- design.md: openspec/changes/structured-error-handling-20270102/design.md (moved to openspec/archive/structured-error-handling-20270102/)

## Merge to main
- All commits on master (main); last commit edd18c3; working tree clean; snooze.json {}

## TG0 — Backend error classes + error handler (complete)
- [x] 0.1 Write failing test: AppError subclasses expose fixed statusCode/code — commit 135a963
- [x] 0.2 Implement backend/src/errors/app-error.ts — commit 135a963
- [x] 0.3 Write failing test: errorHandler maps AppError → 4xx + warn, unexpected → 500 sanitized + error, no stack leak — commit 5395a7a
- [x] 0.4 Implement errorHandler(logger) in app.ts — commit 5395a7a
- [x] 0.5 Deploy gate: human integrates and deploys TG0 to dev. Do not start TG1. — deploy confirmed

## TG1 — Validation middleware + controller migrations (complete)
- [x] 1.1 Write failing test: validation middleware throws ValidationError(details) — commit a4b5606
- [x] 1.2 Update validation middleware to throw ValidationError — commit a4b5606
- [x] 1.3 Write failing test: controller throws ConflictError/NotFoundError/UnauthorizedError — commit 13a727c
- [x] 1.4 Migrate controllers (auth duplicate→Conflict, missing→NotFound, bad creds→Unauthorized, rbac/mfa known failures) — commit 13a727c
- [x] 1.5 Deploy gate: human integrates and deploys TG1 to dev. Do not start TG2. — deploy confirmed

## TG2 — Frontend ApiError.code + formatApiError + per-field details (complete)
- [x] 2.1 Write failing test: ApiError carries code; formatApiError prefers code, returns details for 400 — commit d1bc974
- [x] 2.2 Implement ApiError.code + formatApiError code-preference + details — commit d1bc974
- [x] 2.3 Wire useLoginScreen/useRolesScreen to render per-field details — commit f760bed
- [x] 2.4 Deploy gate: human integrates and deploys TG2 to dev. Do not start TG3. — deploy confirmed

## TG3 — Frontend error boundary + unhandledRejection (complete)
- [x] 3.1 Write failing test: top-level error boundary catches render errors and shows reload fallback — commit 6d6f816
- [x] 3.2 Implement error boundary + unhandledRejection handler — commit 6d6f816
- [x] 3.3 Mount error boundary at app root; register unhandledRejection handler — commit f93dfa4
- [x] 3.4 Deploy gate: human integrates and deploys TG3 to dev. Do not start TG4. — deploy confirmed

## TG4 — Validation gate (complete)
- [x] 4.1 habit-hooks clean on backend/src/errors/ and frontend error boundary — NOT WIRED (habit-hooks config is placeholder; `habit-hooks check` errors out). Recorded not clean in change.json.
- [x] 4.2 stryker mutation score >= 80% on design.md targets — passed: backend 82.97% >= 80% (app-error.ts 95.24%, validation 100.00%)
- [x] 4.3 All vitest tests green (backend 395, frontend 65, root 11 = 471 total)
- [x] 4.4 Deploy gate: human integrates and deploys TG4 to prod — deploy confirmed

## Last applied commit
- edd18c3 apply TG4: harden mutation tests + stryker config (green)

## Mutation gate result
- stryker backend: 82.97% >= 80% break threshold — PASSED. Recorded in change.json.
