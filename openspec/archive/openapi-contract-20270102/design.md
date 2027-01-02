# Design: OpenAPI contract — backend endpoint documentation

## Status
designed

## Source
- spec.md: openspec/changes/openapi-contract-20270102/spec.md

## Existing files/patterns (codebase context)
- `backend/src/auth/routes.ts` — all route definitions + middleware (requireAuth, requireMfa, requireRole, validate)
- `backend/src/errors/app-error.ts` — AppError taxonomy (statusCode, code) after structured-error-handling change
- `backend/src/validation/schemas.js` — zod schemas for request bodies
- `openspec/changes/structured-error-handling-20270102/` — prior art: error taxonomy contract

## Data & integrations
- Persistence: none.
- External: none.
- Transports: none (documentation artifact only).

## Technical approach
- Create `openspec/changes/openapi-contract-20270102/openapi.yaml`: OpenAPI 3.1 YAML.
- `openapi: 3.1.0`; `info` (title, version); `servers` (local); `paths` for every endpoint in spec.md; `components.schemas` for request/response bodies; `components.securitySchemes.bearerAuth` (HTTP Bearer); shared `components.responses` per structured-error status.
- `security: [{ bearerAuth: [] }]` on protected operations only; public operations omit `security`.
- Error responses reference shared structured-error schemas `{error, code, details?}`; 400 includes `details`.
- No TypeScript implementation code is added or changed. The spec is documentation only.

## Mutation tests (red)
Runner: stryker (backend/stryker.conf.mjs)
Threshold: 80% mutants killed
Status: N/A — the deliverable is a static OpenAPI YAML documentation file, not executable TypeScript. Stryker mutates TS source; there are no TS mutants to kill and no test files to run against. Mutation score not applicable; recorded as N/A in change.json.

## Risks, migration & rollback
- Risks: spec drifts from routes (documentation-only, no enforcement); sensitive MFA values (secret/recoveryCodes) documented without examples; bearerAuth applied inaccurately vs middleware.
- Migration: add openapi.yaml; review against routes.ts and app-error.ts at apply.
- Rollback: delete `openspec/changes/openapi-contract-20270102/openapi.yaml`.

## ui-ux-pro-max
- Applies: no — backend documentation only, no UI/design pages.

## Links
- apply: openspec/changes/openapi-contract-20270102/ (pending)
