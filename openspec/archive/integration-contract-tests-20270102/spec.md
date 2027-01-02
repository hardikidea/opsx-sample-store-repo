# Spec: Integration tests and Contract tests under the testing hood

## Status
specified

## Source
- proposal.md: openspec/changes/integration-contract-tests-20270102/proposal.md

## Contracts

### Backend integration test contract (supertest)
Routes and expected status codes:
- GET / → 200 { name, service }
- GET /health → 200 { status }
- GET /health/time → 200 { now }
- POST /auth/register → 201 / 400 / 409
- POST /auth/login → 200 / 401
- POST /auth/refresh → 200 / 401
- POST /auth/logout → 200 / 401
- POST /auth/password-reset/request → 200 / 400
- POST /auth/password-reset/confirm → 200 / 401
- POST /auth/mfa/enroll → 200 / 401 / 409
- POST /auth/mfa/verify → 200 / 401 / 409
- GET /auth/me → 200 / 401
- GET /auth/mfa-protected → 200 / 401
- GET /auth/admin → 200 / 401 / 403
- POST /auth/rbac/roles → 201 / 400 / 403 / 409
- GET /auth/rbac/roles → 200
- GET /auth/rbac/roles/{id} → 200 / 404
- PATCH /auth/rbac/roles/{id} → 200 / 404 / 409
- DELETE /auth/rbac/roles/{id} → 200 / 404
- POST /auth/rbac/permissions → 201 / 400 / 403 / 409
- GET /auth/rbac/permissions → 200
- POST /auth/rbac/users/{userId}/roles → 200 / 400 / 403 / 404
- DELETE /auth/rbac/users/{userId}/roles/{roleId} → 200 / 404
- GET /auth/rbac/users/{userId}/roles → 200
- POST /auth/rbac/users/{userId}/permissions → 200 / 400 / 403 / 404
- DELETE /auth/rbac/users/{userId}/permissions/{permissionId} → 200 / 404
- GET /auth/rbac/users/{userId}/permissions → 200

### Contract test contract (openapi.yaml validation)
- openapi.yaml valid OpenAPI 3.1 YAML
- Every route declared with method, path, auth requirement
- bearerAuth on protected routes only; public routes omit security
- Structured error responses per AppError taxonomy (400/401/403/404/409/500)
- Error schema: { error, code, details? }

### e2e contract (Playwright)
- Health API returns status ok
- Homepage renders app root element
- Auth flow: register → login → access protected route → 401 without token
- RBAC flow: admin CRUD roles/permissions; viewer read-only; regular user denied
- Manual bearer token header across requests; cleanup after each test
