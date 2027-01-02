# Spec: OpenAPI contract — backend endpoint documentation

## Status
specified

## Source
- proposal.md: openspec/changes/openapi-contract-20270102/proposal.md

## Contracts

### Format
OpenAPI 3.1, YAML, at `openspec/changes/openapi-contract-20270102/openapi.yaml`.

### Auth scheme
`bearerAuth`: HTTP Bearer (JWT). Applied per-operation to protected routes; omitted on public routes (GET /, GET /health/*, POST /auth/register, POST /auth/login, POST /auth/password-reset/request).

### Structured error response (shared)
All AppError-mapped responses use `{ error: string; code: string; details? }`:
- 400 VALIDATION_ERROR, details: { path: string[]; message: string }[]
- 401 UNAUTHORIZED
- 403 FORBIDDEN
- 404 NOT_FOUND
- 409 CONFLICT
- 500 INTERNAL_ERROR (stack never in body)

### Endpoints
Public:
- GET / → 200 { name, service }
- GET /health → 200 { status }
- GET /health/time → 200 { now }
- POST /auth/register → 201 { user, accessToken, refreshToken }; 400; 409
- POST /auth/login → 200 { accessToken, refreshToken, ...mfaRequired }; 401; 200 mfaRequired
- POST /auth/refresh → 200 { accessToken, refreshToken }; 401
- POST /auth/logout → 200 { ok }
- POST /auth/password-reset/request → 200 { ok }
- POST /auth/password-reset/confirm → 200 { ok }; 401

Authenticated (bearerAuth):
- POST /auth/mfa/enroll → 200 { secret, recoveryCodes }; 401; 409
- POST /auth/mfa/verify → 200 { ok }; 401; 409
- GET /auth/me → 200 { user }; 401
- GET /auth/mfa-protected → 200 { ok }; 401 (requires MFA)
- GET /auth/admin → 200 { ok }; 401 (requires admin role)

RBAC (bearerAuth + admin role):
- POST /rbac/roles → 201 { role }; 400; 409
- GET /rbac/roles → 200 { roles }
- GET /rbac/roles/:id → 200 { role }; 404
- PATCH /rbac/roles/:id → 200 { role }; 404; 409
- DELETE /rbac/roles/:id → 200 { ok }; 404
- POST /rbac/permissions → 201 { permission }; 400; 409
- GET /rbac/permissions → 200 { permissions }
- POST /rbac/users/:userId/roles → 200 { roles }; 400; 404
- DELETE /rbac/users/:userId/roles/:roleId → 200 { ok }
- GET /rbac/users/:userId/roles → 200 { roles }
- POST /rbac/users/:userId/permissions → 200 { permissions }; 400; 404
- DELETE /rbac/users/:userId/permissions/:permissionId → 200 { ok }
- GET /rbac/users/:userId/permissions → 200 { permissions }

### Out of scope
Runtime enforcement, drift tests, SDK generation, frontend contracts.
