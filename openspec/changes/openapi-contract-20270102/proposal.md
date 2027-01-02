# Proposal: OpenAPI contract — backend endpoint documentation

## Status
proposed

## One-line summary
Add an OpenAPI 3.1 YAML spec documenting every backend endpoint (root, health, auth, MFA, RBAC, password reset, me) as human-readable documentation, reusing the existing structured error taxonomy.

## Problem
The backend exposes roughly 20 REST endpoints across auth, MFA, RBAC, and password reset, but there is no machine- or human-readable contract describing request/response shapes, auth requirements, or structured error bodies. Consumers must infer the contract from route handlers.

## Proposed change
- Add `openspec/changes/openapi-contract-20270102/openapi.yaml`: OpenAPI 3.1 YAML documenting all backend endpoints with full request/response schemas and structured error responses per status code.
- Single global `bearerAuth` (JWT Bearer) scheme; applied to protected routes only. Health, root, register, login, and password-reset/request stay public.
- Error bodies reuse the `AppError` taxonomy: ValidationError 400, Unauthorized 401, Forbidden 403, NotFound 404, Conflict 409, Internal 500, each `{error, code, ...details}`.

## Scope (in / out)
- In: OpenAPI 3.1 YAML spec for all backend endpoints.
- Out: runtime contract enforcement, drift tests, client SDK generation, OpenAPI 3.0, JSON format, log aggregation, alerting.

## Budgets
- proposal.md lines: max 150
- design.md lines: max 250

## Acceptance criteria
- [ ] AC1: openapi.yaml is valid OpenAPI 3.1 YAML — Verify: openapi/swagger parser parses without error
- [ ] AC2: every backend route appears with method, path, auth, request, responses — Verify: spec review
- [ ] AC3: structured error bodies use the AppError taxonomy codes — Verify: spec review against backend/src/errors/app-error.ts
- [ ] AC4: bearerAuth applied to all protected routes — Verify: spec review against backend/src/auth/routes.ts

## Approval
- Control plane PR: pending
- Approved by: <owner> at <date>
