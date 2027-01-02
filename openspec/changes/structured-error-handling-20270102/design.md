# Design: Structured error handling — beyond generic 500 catch-all

## Status
designed

## Source
- spec.md: openspec/changes/structured-error-handling-20270102/spec.md

## Existing files/patterns (codebase context)
- `backend/src/app.ts:8` — `errorHandler(logger)` returns 500 for every error via `logger.error(String(err))`.
- `backend/src/auth/controllers/auth.controller.ts:57` — ad-hoc `err.message === "email already registered"` → 409; all others 500.
- `backend/src/auth/controllers/rbac.controller.ts` — many try/catch → `res.status(500)`.
- `backend/src/auth/controllers/mfa.controller.ts` — try/catch → `res.status(500)`.
- `backend/src/db/migration-runner.ts` — prior art: `MigrationError extends Error` with `name`, `migrationName`, `cause`.
- `frontend/src/api/client.ts` — `ApiError {status, message}`; `formatApiError(err, fallback)` status→message map.
- `Logger.create()`/`Logger.createNull()` Nullables pattern already in place.

## Data & integrations
- Persistence: none.
- External: none.
- Transports: Express error middleware; fetch-based ApiClient; React error boundary.

## Technical approach
- Backend module `backend/src/errors/app-error.ts`: base `AppError {statusCode, code}` + subclasses per HTTP status (400/401/403/404/409/500), each with fixed `code`. `ValidationError` carries `details`.
- `errorHandler(logger)` in `app.ts`: `err instanceof AppError` → `res.status(err.statusCode).json({error, code, ...details})` + `logger.warn`; otherwise → `500 {error:"internal server error", code:"INTERNAL_ERROR"}` + `logger.error`. Stack never in response body.
- Validation middleware throws `ValidationError` (with Zod issue `details`) instead of `res.status(400)` directly.
- Controllers: replace manual try/catch 500 with typed throws where domain error identifiable (auth duplicate→Conflict, missing→NotFound, bad creds→Unauthorized, etc.); unknown service failures propagate to handler → 500.
- Frontend `client.ts`: `ApiError` gains optional `code` parsed from response body; `formatApiError` prefers `err.code`, then status map, then `fallback`; returns `details` for 400.
- Frontend: top-level React error boundary + `window.onunhandledrejection` handler showing "Something went wrong / reload" fallback; screens opt-in to per-field `details`.

## Mutation tests (red)
Runner: stryker (backend/stryker.conf.mjs)
Threshold: 80% mutants killed
Status: RED — mutation tests not yet written (this design.md target)
Targets:
- AppError subclasses (statusCode/code fixed per class)
- errorHandler: AppError → 4xx + warn; unexpected → 500 sanitized + error; no stack leak
- ValidationError details propagation through validation middleware + handler
- ApiError.code parsing; formatApiError code-preference + details for 400
- React error boundary catch + reload fallback

## Risks, migration & rollback
- Risks: mis-mapping a genuine infra failure to 4xx; leaking stack/internal detail to client; frontend error boundary swallowing real bugs; missing controller migrations leaving 500s (acceptable — handler catches them).
- Migration: add error classes + handler; wire validation middleware; migrate controllers incrementally per task group; frontend ApiError/code + error boundary.
- Rollback: revert to single 500 handler; remove error classes; revert frontend to status-only ApiError.

## ui-ux-pro-max
- Applies: yes — frontend error boundary fallback UI ("Something went wrong / reload") and per-field validation message rendering.
- Decision: confirmed during explore phase (user approved error boundary + unhandledRejection handler). No separate ui-ux-pro-max session required; fallback UI specified inline in design + tasks.

## Links
- apply: openspec/changes/structured-error-handling-20270102/ (pending)
