# Design: Rate limiting — throttling middleware

## Status

designed

## Source

- spec.md: openspec/changes/rate-limiting/spec.md (approved)

## Implementation boundary

Backend Express middleware + Redis shared state; boundary sits between HTTP transport and route handlers, applied globally via app.use().

## Technical approach

- Stack: Express 5, TypeScript strict, ioredis, vitest + supertest, stryker for mutation testing
- Middleware: factory function `rateLimit(redisClient, options)` returning Express middleware; extracts client IP from `x-forwarded-for` (first entry) falling back to `req.ip`
- Sliding window log: Redis ZSET per IP key `ratelimit:{ip}`; each request ZADDs current timestamp as score; ZREMRANGEBYSCORE prunes entries older than window start; ZCARD counts remaining; key TTL = window size + 1 minute
- Atomicity: Lua script performs prune + count + add in one atomic Redis call
- Response: sets X-RateLimit-Limit, X-RateLimit-Remaining, X-RateLimit-Reset on every allowed request; returns 429 + Retry-After when exceeded
- Fail open: if Redis is unavailable, requests proceed (logged error); optional env `RATE_LIMIT_FAIL_CLOSED` to reverse
- Exempt routes: `/` and `/health` bypass middleware entirely
- Nullables: `create()` / `createNull()` with embedded Redis stub in production code; no vi.mock in tests

## Architecture Decisions

### Decision: sliding window log over fixed window

- Benefit: smooth request distribution, no burst at window edges
- Trade-off: higher Redis memory per IP (stores timestamps, not just counter)

### Decision: fail open on Redis outage

- Benefit: rate limiter never becomes a single point of failure that blocks all traffic
- Trade-off: clients may exceed limits during Redis outages

### Decision: ioredis client

- Benefit: Lua script support, widely adopted, TypeScript compatible
- Trade-off: new production dependency

## Data Flow & Interfaces

```text
Client Request
        │
        ▼
Express app.use(rateLimit) ─────► Redis ZSET (sliding window per IP)
        │
        ├─ within limit ───► route handler (X-RateLimit-* headers set)
        └─ over limit ─────► HTTP 429 + Retry-After
```

- Key Interfaces / Contracts: `RateLimiter` — `check(ip: string): { allowed: boolean; remaining: number; reset: number; retryAfter?: number }`

## File Changes

- `src/middleware/rate-limit.ts` (new) — rate limit middleware factory
- `src/infrastructure/redis.ts` (new) — Redis client wrapper with create()/createNull()
- `src/app.ts` (modified) — mount rateLimit middleware globally, exempt / and /health
- `backend/src/__tests__/rate-limit.test.ts` (new) — vitest tests written first (red)
- `backend/src/__tests__/redis.test.ts` (new) — vitest tests for Redis wrapper

## Risks, Migration & Rollback

- Risks: x-forwarded-for spoofing if LB not configured; Redis memory growth under high cardinality IP traffic; fail-open allows temporary over-limit during outages
- Migration: none (no schema changes); set REDIS_URL in production env
- Rollback: remove middleware from app.ts, delete new files, remove ioredis dependency

## Mutation testing (scoped to this design.md target)

- Runner: stryker (backend/stryker.conf.mjs)
- Threshold: 80% mutants killed
- Mutants written: red (not yet implemented)
- Targets: rate-limit middleware check logic, Redis wrapper, header computation, 429 response

## UI/design pages (lazy ui-ux-pro-max)

- Applies: no — backend middleware only, no rendered UI pages
- ui-ux-pro-max: not required

## Coaching

- habit-hooks: clean
- habit-hooks-review: pending

## Links

- apply: openspec/changes/rate-limiting/ (pending)
