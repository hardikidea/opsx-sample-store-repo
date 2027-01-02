# Design: Integration tests and Contract tests under the testing hood

## Status
designed

## Source
- spec.md: openspec/changes/integration-contract-tests-20270102/spec.md

## Existing files/patterns (codebase context)
- backend/src/__tests__/openapi.contract.test.ts — existing OpenAPI contract test (static YAML validation)
- backend/src/auth/routes.ts — all route definitions + middleware (requireAuth, requireMfa, requireRole, validate)
- backend/src/errors/app-error.ts — AppError taxonomy (statusCode, code)
- backend/src/__tests__/index.test.ts — startup test pattern using createServer
- backend/src/__tests__/redis.test.ts — Nullables create()/createNull() pattern with embedded stubs
- backend/src/auth/__tests__/auth.routes.test.ts — existing auth route test exemplar
- openspec/changes/openapi-contract-20270102/openapi.yaml — archived OpenAPI spec (prior art)
- e2e/tests/health.spec.ts, e2e/tests/homepage.spec.ts — existing e2e specs
- e2e/fixtures/test-fixtures.ts — Playwright fixtures with backend APIRequestContext
- e2e/global-setup.ts, e2e/playwright.config.ts — e2e setup wiring

## Data & integrations
- Persistence: tests use the real backend DB (Docker Compose MySQL + Prisma); cleanup after each test.
- External: Redis via Docker Compose; fail-open caching, no real Redis required for tests.
- Auth: JWT bearer tokens obtained via login API; manual Authorization header in e2e.
- Transports: HTTP (supertest for integration; Playwright request for e2e).

## Technical approach
- Backend integration tests: vitest + supertest against createServer() with test DB; one test file per domain (health, auth, rbac).
- Contract tests: extend openapi.contract.test.ts to validate runtime routes against openapi.yaml; add new openapi.yaml under openspec/changes/integration-contract-tests-20270102/.
- Route handler contracts: status code + response shape assertions per spec.md table; structured error body validation.
- e2e tests: Playwright with Docker Compose global-setup (services up, Prisma migrate, seed admin/viewer/regular users); manual bearer token; global-teardown tears down services.
- Nullables: any new infrastructure wrapper (test DB client, API client) provides create()/createNull(); no vi.mock; embedded production-code stubs only.

## Mutation tests (red)
Runner: stryker (backend/stryker.conf.mjs)
Threshold: 80% mutants killed on design.md targets
Status: red — no implementation code added yet; integration and e2e test files are not stryker targets (stryker.conf.mjs mutates src/auth/**/*.ts only). Mutation gate N/A for test-only change unless design.md target adds backend runtime code.

## Risks, migration & rollback
- Risks: e2e Docker Compose unavailable in CI; bearer token expiry mid-run; test DB pollution across tests; contract drift after archive moves openapi.yaml path.
- Mitigation: global-setup health-check + re-login fixture; cleanup after each test; parameterize spec path; update path at archive.
- Migration: add test files + global-setup/teardown; no production code changes.
- Rollback: delete test files and global-setup/teardown; revert package.json devDependencies if any added.

## ui-ux-pro-max
- Applies: no — backend tests and e2e Playwright, no UI/design pages.

## Links
- apply: openspec/changes/integration-contract-tests-20270102/ (pending)
