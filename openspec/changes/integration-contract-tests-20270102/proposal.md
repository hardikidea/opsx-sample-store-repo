# Proposal: Integration tests and Contract tests under the testing hood

## Status
proposed

## One-line summary
Add backend HTTP integration tests (supertest against all Express routes), OpenAPI contract tests (validate openapi.yaml against actual routes), route handler contract tests (status codes, response shapes, error taxonomy), and e2e Playwright tests (smoke + auth + RBAC flows) against Docker Compose + seeded DB.

## Problem
The backend exposes roughly 20 REST endpoints across auth, MFA, RBAC, password reset, health, and root, but has no HTTP integration tests exercising routes end-to-end, no contract tests validating the OpenAPI spec against running routes, and no e2e auth/RBAC flows. The existing openapi.contract.test.ts only validates static YAML structure, not runtime behavior.

## Proposed change
- Add backend integration tests: supertest against all routes (GET /, GET /health, GET /health/time, all /auth/*), asserting status codes, response shapes, and structured error bodies.
- Add contract tests: extend openapi.contract.test.ts to validate routes, auth schemes, error responses, and schemas against openapi.yaml; add new openapi.yaml under this change-id.
- Add e2e Playwright tests: smoke + auth (register/login/protected access) + RBAC CRUD flows against Docker Compose + seeded DB (admin/viewer/regular users), manual bearer token header, cleanup after each test.
- Add e2e global-setup/global-teardown: Docker Compose spin-up, Prisma migrate deploy, DB seeding, teardown.

## Scope (in / out)
- In: backend supertest integration tests, OpenAPI contract tests, route handler contracts, e2e Playwright auth+RBAC flows, Docker Compose test environment.
- Out: frontend unit tests, new backend runtime code, OpenAPI runtime enforcement, client SDK generation, production alerting.

## Budgets
- proposal.md lines: max 150
- design.md lines: max 250

## Acceptance criteria
- [ ] AC1: All backend routes have integration tests asserting 200/201/400/401/403/404/409 status codes — Verify: vitest green
- [ ] AC2: openapi.yaml valid OpenAPI 3.1; every route declared with method, path, auth — Verify: contract test green
- [ ] AC3: bearerAuth on protected routes only; public routes omit security — Verify: contract test green
- [ ] AC4: Structured error responses per AppError taxonomy (400/401/403/404/409/500) — Verify: contract test green
- [ ] AC5: e2e health + homepage smoke pass — Verify: playwright test green
- [ ] AC6: e2e auth flow register→login→protected→401-without-token passes — Verify: playwright test green
- [ ] AC7: e2e RBAC admin CRUD / viewer read-only / regular user denied passes — Verify: playwright test green

## Approval
- Control plane PR: pending
- Approved by: <owner> at <date>
