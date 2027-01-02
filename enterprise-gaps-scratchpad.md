# Scratchpad — enterprise checklist for opsx-sample-store-repo

Baseline confirmed: the repo holds only a math unit-test sample, a minimal Express health endpoint, a React/Vite shell, Terraform scaffolding, Docker Compose (MySQL/Redis), drift-check CI, pre-commit guard, and OpenSpec flux spec artifacts.

Missing items to reach enterprise application:

## Security & identity

- [X] Authentication (JWT/OIDC/session)
- [X] Authorization / RBAC — role and permission model
- [X] Secret management — vault, remove hardcoded passwords from `.env`
- [X] Rate limiting — throttling middleware
- [X] Security headers (Helmet/CSP/CORS)
- [X] Input validation schema — shared validation layer (Zod/Joi)

## Backend / API

- [X] Business domain layer — beyond health endpoint
- [X] Database migrations — migration tooling for MySQL
- [X] Structured logging — replace `console.error`
- [X] Structured error handling — beyond generic 500 catch-all
- [X] API contract — OpenAPI/Swagger spec

## Frontend

- [X] State management
- [X] Protected routes — auth-aware routing
- [X] Form validation

## Data / caching

- [X] Redis integration — wire into app
- [X] Backup / restore — database backup strategy

## Observability

- [ ] Metrics (Prometheus)
- [ ] Distributed tracing
- [ ] Alerting
- [ ] Log aggregation

## Testing

- [X] Integration tests
- [X] Contract tests
- [X] Load / performance tests

## CI/CD & deployment

- [ ] Build / deploy pipeline
- [ ] Canary / blue-green deployment
- [ ] Dependency vulnerability scanning (Snyk/CodeQL)

## Operations & compliance

- [ ] Runbooks
- [X] Audit logging
- [ ] Multi-environment promotion — env parity gating

## OpenSpec / governance

- [ ] Proposal / spec / design coverage for enterprise capabilities
