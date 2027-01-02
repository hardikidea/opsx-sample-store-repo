# Tasks: Integration tests and Contract tests under the testing hood

## Status: proposed

## Source
- design.md: openspec/changes/integration-contract-tests-20270102/design.md

## Merge to main
- All commits on master (main); working tree clean; snooze.json {}

## TG0 — Change artifacts (pre-apply bundle)
- [ ] 0.1 Write proposal.md (max 150 lines) — Verify: openspec validate --all --strict clean
- [ ] 0.2 Write spec.md (contracts/interfaces only) — Verify: design story entry requires approved spec.md
- [ ] 0.3 Write design.md (max 250 lines, mutation tests red) — Verify: openspec validate --all --strict clean
- [ ] 0.4 Write tasks.md + change.json — Verify: stage = proposed
- [ ] 0.5 Pre-apply commit: bundle proposal.md, spec.md, design.md, tasks.md, change.json — Verify: green commit (no implementation code)

## TG1 — Backend integration tests (supertest)
- [ ] 1.1 Write failing test: GET / returns 200 { name, service } — red (vitest)
- [ ] 1.2 Implement integration test for GET / — green (vitest)
- [ ] 1.3 Write failing test: GET /health returns 200 { status } — red
- [ ] 1.4 Implement integration test for GET /health — green
- [ ] 1.5 Write failing test: GET /health/time returns 200 { now } — red
- [ ] 1.6 Implement integration test for GET /health/time — green
- [ ] 1.7 Write failing test: POST /auth/register returns 201 / 400 / 409 — red
- [ ] 1.8 Implement integration test for POST /auth/register — green
- [ ] 1.9 Write failing test: POST /auth/login returns 200 / 401 — red
- [ ] 1.10 Implement integration test for POST /auth/login — green
- [ ] 1.11 Write failing test: POST /auth/refresh returns 200 / 401 — red
- [ ] 1.12 Implement integration test for POST /auth/refresh — green
- [ ] 1.13 Write failing test: POST /auth/logout returns 200 / 401 — red
- [ ] 1.14 Implement integration test for POST /auth/logout — green
- [ ] 1.15 Write failing test: POST /auth/password-reset/* returns 200 / 400 / 401 — red
- [ ] 1.16 Implement integration test for password reset — green
- [ ] 1.17 Write failing test: POST /auth/mfa/enroll returns 200 / 401 / 409 — red
- [ ] 1.18 Implement integration test for MFA enroll — green
- [ ] 1.19 Write failing test: POST /auth/mfa/verify returns 200 / 401 / 409 — red
- [ ] 1.20 Implement integration test for MFA verify — green
- [ ] 1.21 Write failing test: GET /auth/me returns 200 / 401 — red
- [ ] 1.22 Implement integration test for GET /auth/me — green
- [ ] 1.23 Write failing test: GET /auth/mfa-protected returns 200 / 401 — red
- [ ] 1.24 Implement integration test for MFA protected — green
- [ ] 1.25 Write failing test: GET /auth/admin returns 200 / 401 / 403 — red
- [ ] 1.26 Implement integration test for admin route — green
- [ ] 1.27 Write failing test: RBAC roles CRUD returns 200 / 201 / 400 / 403 / 404 / 409 — red
- [ ] 1.28 Implement integration test for RBAC roles — green
- [ ] 1.29 Write failing test: RBAC permissions CRUD returns 200 / 201 / 400 / 403 / 404 — red
- [ ] 1.30 Implement integration test for RBAC permissions — green
- [ ] 1.31 Write failing test: RBAC user-role/user-permission mappings return 200 / 400 / 403 / 404 — red
- [ ] 1.32 Implement integration test for RBAC user mappings — green
- [ ] 1.33 All backend integration tests green — Verify: vitest green on new test files
- [ ] 1.34 Deploy gate: human integrates and deploys TG1 to dev — awaiting human deploy

## TG2 — Contract tests (OpenAPI + route handler contracts)
- [ ] 2.1 Write failing test: new openapi.yaml under change-id is valid OpenAPI 3.1 — red
- [ ] 2.2 Add new openapi.yaml with all routes, bearerAuth, structured errors — green
- [ ] 2.3 Write failing test: extend openapi.contract.test.ts to validate routes against new spec — red
- [ ] 2.4 Extend openapi.contract.test.ts — green
- [ ] 2.5 Write failing test: validate routes against archived openapi-contract-20270102 spec — red
- [ ] 2.6 Add validation against archived spec — green
- [ ] 2.7 All contract tests green — Verify: vitest green on contract test files
- [ ] 2.8 Deploy gate: human integrates and deploys TG2 to dev — awaiting human deploy

## TG3 — e2e Playwright tests (smoke + auth + RBAC)
- [ ] 3.1 Write failing test: health API returns status ok (e2e) — red
- [ ] 3.2 Implement health e2e test — green
- [ ] 3.3 Write failing test: homepage renders app root (e2e) — red
- [ ] 3.4 Implement homepage e2e test — green
- [ ] 3.5 Write failing test: auth flow register→login→protected→401-without-token (e2e) — red
- [ ] 3.6 Implement auth e2e test — green
- [ ] 3.7 Write failing test: RBAC admin CRUD roles/permissions (e2e) — red
- [ ] 3.8 Implement RBAC admin e2e test — green
- [ ] 3.9 Write failing test: RBAC viewer read-only / regular user denied (e2e) — red
- [ ] 3.10 Implement RBAC viewer/regular user e2e test — green
- [ ] 3.11 Add e2e global-setup: Docker Compose up, Prisma migrate, seed users — Verify: services start
- [ ] 3.12 Add e2e global-teardown: Docker Compose down — Verify: services stop
- [ ] 3.13 All e2e tests green — Verify: playwright test green
- [ ] 3.14 Deploy gate: human integrates and deploys TG3 to dev — awaiting human deploy

## TG4 — Validation gate
- [ ] 4.1 tsc clean — Verify: tsc --noEmit
- [ ] 4.2 eslint --max-warnings 0 clean — Verify: eslint
- [ ] 4.3 habit-hooks check — placeholder gap, recorded in change.json (pre-approved)
- [ ] 4.4 stryker mutation — N/A (test-only change, no design.md runtime targets); record N/A in change.json
- [ ] 4.5 All tests green (vitest + playwright) — Verify: full test suite green
- [ ] 4.6 Deploy gate: human integrates and deploys to prod — awaiting human deploy

## Last applied commit
- none (change not yet applied)

## Mutation gate result
- N/A (test-only change; no src/auth/**/*.ts implementation to mutate)
