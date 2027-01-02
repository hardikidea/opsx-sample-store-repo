# Tasks: Structured error handling — beyond generic 500 catch-all

## Status
planned

## Source
- design.md: openspec/changes/structured-error-handling-20270102/design.md

Acceptance criteria (one automated test per criterion):

- [ ] AC1: Throwing AppError subclass from controller yields matching 4xx status + {error, code} body — Verify: vitest error handler + controller tests
- [ ] AC2: Unexpected error yields 500 {error:"internal server error", code:"INTERNAL_ERROR"}, stack not leaked — Verify: vitest app error handler test
- [ ] AC3: Validation middleware 400 uses {error, code:"VALIDATION_ERROR", details} — Verify: vitest validation test
- [ ] AC4: Frontend ApiError carries code; formatApiError prefers code over status fallback — Verify: vitest client.test.ts
- [ ] AC5: Frontend error boundary catches render errors and shows reload fallback — Verify: vitest/react test
- [ ] AC6: mutation score >= 80% on design.md targets — Verify: stryker report >= 80%
- [ ] AC7: habit-hooks clean on backend/src/errors/ and frontend error boundary — Verify: habit-hooks check

## TG0 — Backend error classes + error handler (TDD red first)
- [x] 0.1 Write failing test: AppError subclasses expose fixed statusCode/code — Verify: red, vitest `app-error` — prerequisite: none — commit 135a963
- [x] 0.2 Implement `backend/src/errors/app-error.ts` (AppError base + subclasses) — Verify: green, vitest `app-error` — prerequisite: 0.1 — commit 135a963
- [x] 0.3 Write failing test: errorHandler maps AppError → 4xx + warn, unexpected → 500 sanitized + error, no stack leak — Verify: red, vitest `app.error-handler` — prerequisite: 0.2 — commit 5395a7a
- [x] 0.4 Implement `errorHandler(logger)` in `app.ts` — Verify: green, vitest `app.error-handler` — prerequisite: 0.3 — commit 5395a7a
- [ ] 0.5 Deploy gate: human integrates and deploys TG0 to dev. Do not start TG1. — awaiting human deploy

## TG1 — Validation middleware + controller migrations (TDD red first)
- [x] 1.1 Write failing test: validation middleware throws ValidationError(details), handler returns {error, code:"VALIDATION_ERROR", details} — Verify: red, vitest `validation` — prerequisite: 0.4 — commit a4b5606
- [x] 1.2 Update validation middleware to throw ValidationError — Verify: green, vitest `validation` — prerequisite: 1.1 — commit a4b5606
- [x] 1.3 Write failing test: controller throws ConflictError/NotFoundError/UnauthorizedError for identifiable domain failures — Verify: red, vitest controller tests — prerequisite: 1.2 — commit 13a727c
- [x] 1.4 Migrate controllers (auth duplicate→Conflict, missing→NotFound, bad creds→Unauthorized, rbac/mfa known failures) — Verify: green, vitest controller tests — prerequisite: 1.3 — commit 13a727c
- [ ] 1.5 Deploy gate: human integrates and deploys TG1 to dev. Do not start TG2. — awaiting human deploy

## TG2 — Frontend ApiError.code + formatApiError (TDD red first)
- [x] 2.1 Write failing test: ApiError carries code parsed from response body; formatApiError prefers code, returns details for 400 — Verify: red, vitest `client.test.ts` — prerequisite: 1.4 — commit d1bc974
- [x] 2.2 Implement ApiError.code + formatApiError code-preference + details — Verify: green, vitest `client.test.ts` — prerequisite: 2.1 — commit d1bc974
- [x] 2.3 Wire `useLoginScreen`/`useRolesScreen` to render per-field details where opted in — Verify: green, vitest/react test — prerequisite: 2.2 — commit f760bed
- [x] 2.4 Deploy gate: human integrates and deploys TG2 to dev. Do not start TG3. — deploy confirmed

## TG3 — Frontend error boundary + unhandledRejection (TDD red first)
- [x] 3.1 Write failing test: top-level error boundary catches render errors and shows reload fallback — Verify: red, vitest/react test — prerequisite: 2.3 — commit 6d6f816
- [x] 3.2 Implement error boundary + `unhandledRejection` handler — Verify: green, vitest/react test — prerequisite: 3.1 — commit 6d6f816
- [x] 3.3 Mount error boundary at app root; register unhandledRejection handler — Verify: green, vitest/react test — prerequisite: 3.2 — commit f93dfa4
- [ ] 3.4 Deploy gate: human integrates and deploys TG3 to dev. Do not start TG4. — awaiting human deploy

## TG4 — Validation gate (final deploy gate)
- [ ] 4.1 habit-hooks clean on backend/src/errors/ and frontend error boundary
- [ ] 4.2 stryker mutation score >= 80% on design.md targets (AppError, errorHandler, ValidationError, ApiError/formatApiError, error boundary)
- [ ] 4.3 All vitest tests green (backend `npm test`, frontend `npm test`)
- [ ] 4.4 Deploy gate: human integrates and deploys TG4 to prod

## Merge to main
- All TG commits pushed to origin/master (main); habit-hooks clean; snooze.json {}
