# Load and Performance Tests Specification

## Status
specified

## Source
- proposal.md: openspec/changes/load-performance-tests-20270102/proposal.md (approved)

## Purpose
Define contracts for frontend browser performance measurement and backend concurrent load testing, covering externally observable behavior, thresholds, and execution boundaries.

## Requirements

### Requirement: Frontend CWV measurement
The system SHALL measure Core Web Vitals (LCP, CLS, INP) on each frontend page using Playwright and web-vitals in a real browser.

#### Scenario: Happy path — page loads within budget
- **GIVEN** the frontend dev server is running on localhost:5173 and backend on localhost:3000
- **AND** the browser navigates to a frontend page (login, profile, roles, permissions, user-management, or root)
- **WHEN** the page finishes loading and settles
- **THEN** LCP is reported below 2.5s, CLS below 0.1, and INP below 200ms

#### Scenario: Edge case — slow render under load
- **GIVEN** a page with deferred or large render work
- **WHEN** web-vitals reports the metric
- **THEN** the measurement is still captured and compared against the same threshold

#### Scenario: Failure case — metric exceeds budget
- **GIVEN** a page whose LCP exceeds 2.5s
- **WHEN** the perf test asserts the threshold
- **THEN** the test fails and reports the observed value

### Requirement: Backend concurrent load
The system SHALL exercise backend endpoints with concurrent requests and assert error-rate and latency thresholds.

#### Scenario: Happy path — endpoints stay healthy under load
- **GIVEN** the backend dev server is running on localhost:3000 with a seeded admin user
- **AND** a valid bearer token is obtained via /auth/login
- **WHEN** 50 concurrent requests x 20 iterations are sent to /health and /auth/me
- **THEN** every response returns 200, error-rate is below 1%, and p95 latency is below 500ms

#### Scenario: Edge case — authenticated endpoint under load
- **GIVEN** the /auth/me endpoint requiring a bearer token
- **WHEN** concurrent requests carry the seeded admin token
- **THEN** responses remain 200 and within the p95 threshold

#### Scenario: Failure case — threshold breached
- **GIVEN** an endpoint whose p95 latency exceeds 500ms
- **WHEN** the load test computes percentiles
- **THEN** the test fails and reports the observed p95

## Contracts / interfaces

### Frontend perf contract
- Tool: Playwright (already installed) + web-vitals library
- Metrics enforced per page:
  - LCP < 2.5s — always enforced (reported on every page load)
  - CLS < 0.1 — enforced when web-vitals reports it (finalized on pagehide; test flushes pagehide before reading)
  - INP < 200ms — enforced when web-vitals reports it (requires user interaction; may be undefined on no-interaction loads)
- Targets: login, profile, roles, permissions, user-management, root
- Placement: e2e/tests/perf/*.spec.ts
- Environment: local dev, frontend :5173 + backend :3000 running

### Backend load contract
- Tool: supertest + vitest (already installed; no new dependency)
- Profile: 50 concurrent requests x 20 iterations per endpoint
  - GET /health runs full 50 x 20 (rate-limit-exempt per middleware)
  - GET /auth/me runs 10 x 5 — reduced to stay under the default rate limit (100 requests / 60s per IP). Rate limit is production code (out of scope to change); load profile adjusted accordingly.
- Endpoints: GET /health (public), GET /auth/me (seeded admin bearer token)
- Thresholds: error-rate < 1%, p95 latency < 500ms (every response must be exactly 200)
- Placement: backend/src/__tests__/load/load.test.ts
- Environment: local dev, backend :3000 running

## Out of scope
- CI pipeline wiring (test.yml), production alerting, stress/spike/soak profiles
- k6, artillery, Lighthouse, or other new tooling
- New backend runtime code or frontend runtime changes

## Links
- design.md: openspec/changes/load-performance-tests-20270102/design.md (pending)
