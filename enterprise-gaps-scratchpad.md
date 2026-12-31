# Scratchpad — enterprise checklist for opsx-sample-store-repo

Baseline confirmed: the repo holds only a math unit-test sample, a minimal Express health endpoint, a React/Vite shell, Terraform scaffolding, Docker Compose (MySQL/Redis), drift-check CI, pre-commit guard, and OpenSpec flux spec artifacts.

Missing items to reach enterprise application:

## Security & identity

- [ ] Authentication (JWT/OIDC/session)
- [ ] Authorization / RBAC — role and permission model
- [ ] Secret management — vault, remove hardcoded passwords from `.env`
- [ ] Rate limiting — throttling middleware
- [ ] Security headers (Helmet/CSP/CORS)
- [ ] Input validation schema — shared validation layer (Zod/Joi)

## Backend / API

- [ ] Business domain layer — beyond health endpoint
- [ ] Database migrations — migration tooling for MySQL
- [ ] Structured logging — replace `console.error`
- [ ] Structured error handling — beyond generic 500 catch-all
- [ ] API contract — OpenAPI/Swagger spec

## Frontend

- [ ] State management
- [ ] Protected routes — auth-aware routing
- [ ] Form validation

## Data / caching

- [ ] Redis integration — wire into app
- [ ] Backup / restore — database backup strategy

## Observability

- [ ] Metrics (Prometheus)
- [ ] Distributed tracing
- [ ] Alerting
- [ ] Log aggregation

## Testing

- [ ] Integration tests
- [ ] Contract tests
- [ ] Load / performance tests

## CI/CD & deployment

- [ ] Build / deploy pipeline
- [ ] Canary / blue-green deployment
- [ ] Dependency vulnerability scanning (Snyk/CodeQL)

## Operations & compliance

- [ ] Runbooks
- [ ] Audit logging
- [ ] Multi-environment promotion — env parity gating

## OpenSpec / governance

- [ ] Proposal / spec / design coverage for enterprise capabilities
