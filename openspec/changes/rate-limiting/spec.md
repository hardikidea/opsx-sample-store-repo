# Rate Limiting Specification

## Status

specified

## Source

- proposal.md: openspec/changes/rate-limiting/proposal.md (approved)

## Purpose

Define the public contracts and interfaces for IP-based sliding window rate limiting: middleware signature, Redis client interface, configuration env vars, and HTTP response headers.

## Requirements

### Requirement: rate limit by client IP

The system SHALL limit requests per client IP using a sliding window log.

#### Scenario: Happy path — request within limit

- **GIVEN** a client IP has made fewer than the configured limit of requests in the current window
- **WHEN** the client makes a request
- **THEN** the request proceeds; response includes X-RateLimit-Limit, X-RateLimit-Remaining, X-RateLimit-Reset headers

#### Scenario: Failure case — request exceeds limit

- **GIVEN** a client IP has reached the configured limit of requests in the current window
- **WHEN** the client makes another request
- **THEN** the request is rejected with HTTP 429 and Retry-After header

### Requirement: sliding window log in Redis

The system SHALL store request timestamps per IP in Redis using a sliding window log so multiple backend instances share state.

#### Scenario: Happy path — shared state across instances

- **GIVEN** two backend instances share the same Redis
- **WHEN** a client makes requests to both instances
- **THEN** the combined request count across both instances is subject to the same limit

## Contracts / interfaces

- Middleware `rateLimit(redisClient, options)` — Express middleware; `(req, res, next) => void`
- `redisClient` interface: `zadd(key, score, member)`, `zremrangebyscore(key, min, max)`, `zcard(key)`, `expire(key, ttl)`, `ttl(key)`
- Env: `RATE_LIMIT_MAX_REQUESTS` (default 100), `RATE_LIMIT_WINDOW_MS` (default 60000), `REDIS_URL`
- Response headers: `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`
- HTTP 429 response body: `{ error: "too many requests" }` with `Retry-After` header
- Exempt routes: `/health`, `/`

## Out of scope

- Per-route overrides
- Per-client tiers
- Fail-closed mode (fails open by default)
- Redis cluster or sentinel
- UI or observability dashboards

## Links

- design.md: openspec/changes/rate-limiting/design.md (pending)
