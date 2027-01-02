# Proposal: Structured error handling — beyond generic 500 catch-all

## Status
proposed

## One-line summary
Replace the backend's single generic 500 Express error handler with a typed error taxonomy (AppError base + subclasses per status), and extend the frontend ApiClient/formatApiError to consume structured error codes plus a top-level React error boundary and unhandled-rejection handler.

## Problem
`backend/src/app.ts` returns `500 {error:"internal server error"}` for every error, including expected domain failures (duplicate email, missing resource, bad credentials). Rule 12 requires controllers map expected errors to 4xx and reserve 500 for unexpected failures. Controllers currently duplicate manual try/catch 500 blocks. Frontend `ApiError` carries status but no stable `code`, and `formatApiError` maps status→message without using a server-provided code. No React error boundary exists, so unexpected failures can blank the UI.

## Proposed change
Backend:
- Add `backend/src/errors/app-error.ts`: base `AppError {statusCode, code}` + subclasses `ValidationError`(400), `UnauthorizedError`(401), `ForbiddenError`(403), `NotFoundError`(404), `ConflictError`(409), `InternalError`(500); response body `{error, code, ...details}`.
- Update `errorHandler(logger)` in `app.ts`: `AppError` → matching status + `logger.warn` (expected); otherwise → 500 sanitized + `logger.error` (unexpected). Never leak stack to client.
- Validation middleware throws `ValidationError(details)` instead of `res.status(400)` directly.
- Migrate controllers where a domain error is identifiable (duplicate→Conflict, missing→NotFound, bad creds→Unauthorized, etc.); unknown service failures remain 500 via handler.

Frontend:
- `ApiError` gains optional `code`; populated from response body `code`.
- `formatApiError(err, fallback)` prefers `err.code`, returns `details` for 400 so screens can render per-field messages.
- Add top-level React error boundary + `unhandledRejection` handler with "Something went wrong / reload" fallback.

## Scope (in / out)
- In: backend error classes + handler + validation middleware + controller migrations; frontend ApiError.code + formatApiError + error boundary; vitest tests (red-green); stryker mutation gate on design.md targets.
- Out: OpenAPI/Swagger contract, log aggregation/alerting, distributed tracing, frontend form validation libraries, retry/backoff beyond existing refresh logic.

## Budgets
- proposal.md lines: max 150
- design.md lines: max 250

## Acceptance criteria
- [ ] AC1: Throwing AppError subclass from controller yields matching 4xx status + {error, code} body — Verify: vitest error handler + controller tests
- [ ] AC2: Unexpected error yields 500 {error:"internal server error", code:"INTERNAL_ERROR"}, stack not leaked — Verify: vitest app error handler test
- [ ] AC3: Validation middleware 400 uses {error, code:"VALIDATION_ERROR", details} — Verify: vitest validation test
- [ ] AC4: Frontend ApiError carries code; formatApiError prefers code over status fallback — Verify: vitest client.test.ts
- [ ] AC5: Frontend error boundary catches render errors and shows reload fallback — Verify: vitest/react test
- [ ] AC6: mutation score >= 80% on design.md targets — Verify: stryker report >= 80%
- [ ] AC7: habit-hooks clean on backend/src/errors/ and frontend error boundary — Verify: habit-hooks check

## Approval
- Control plane PR: pending
- Approved by: <owner> at <date>
