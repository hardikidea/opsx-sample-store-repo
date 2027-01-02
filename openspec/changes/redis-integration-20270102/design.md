# Design: Redis integration — real connection + data caching layer

## Status

designed

## Source

- spec.md: openspec/changes/redis-integration-20270102/spec.md (approved)

## Implementation boundary

Backend: `src/infrastructure/redis.ts` (RedisClient/RedisLike + StubbedRedis), `src/app.ts` (createServer signature), `src/index.ts` (bootstrap client creation), `backend/.env.example` + `docker-compose.yml` (REDIS_URL). Boundary sits between HTTP transport and route handlers via the existing rate-limit middleware; caching API is available for future use.

## Technical approach

- Stack: Express 5, TypeScript strict, `redis` package (official client), vitest + supertest, stryker for mutation testing
- Client creation: `index.ts` bootstrap creates `createClient({ url: process.env.REDIS_URL })` only when `REDIS_URL` is set, else `RedisClient.createNull()`; passes client into `createServer(undefined, redisClient)`
- Server wiring: `createServer(authRouter?: Router, redis: RedisClient = RedisClient.createNull())` — redis param optional (defaults to null stub) so existing `createServer()` test call sites stay green; `index.ts` calls `createServer(undefined, redisClient)`
- Caching API: extend `RedisLike` + `RedisClient` with `get(key): Promise<string|null>`, `set(key, value, ttlSeconds?): Promise<void>`, `del(key): Promise<number>`; `StubbedRedis` implements them in-memory (Map + TTL) so all tests stay offline — Nullables pattern, stub lives in production code
- Fail-open: app never crashes on Redis down; rate limiter already fails open per-request; caching wraps get/set in try/catch → cache miss on error with a warn log
- `/health` stays `{ status: "ok" }` — no Redis dependency

## Architecture Decisions

### Decision: `redis` package over ioredis

- Benefit: official Redis client, actively maintained, TypeScript types, Lua eval + get/set support
- Trade-off: new production dependency; differs from archived rate-limiting design (which named ioredis, never installed)
- Compatibility: `RedisLike` is a structural interface, so the `redis` client is wrapped by a thin adapter if needed

### Decision: bootstrap-created client injected into createServer

- Benefit: dependency injection, matches authRouter pattern; testable without env
- Trade-off: `createServer` param order changed to `(authRouter?, redis = createNull())` to avoid misreading a Router as redis

### Decision: fail-open on Redis outage

- Benefit: Redis is never a single point of failure blocking all traffic
- Trade-off: caching silently degrades to cache miss during outages

## Domains

| Domain | Existing or New | Notes |
|--------|-----------------|-------|
| backend infrastructure | existing | RedisClient wrapper, rate-limit middleware, bootstrap |
| backend configuration | existing | .env.example, docker-compose env |

## Data Flow & Interfaces

```text
index.ts bootstrap
        │
        ▼
createClient({ url: REDIS_URL }) ──► Redis (opsx-redis:6379)
        │
        ▼
createServer(undefined, redisClient) ──► rateLimit(redis) per request
        │
        ├─ within limit ──► route handler (X-RateLimit-* headers)
        └─ over limit ───► HTTP 429 + Retry-After
```

- **Key Interfaces / Contracts:** `RedisClient` — `get(key)`, `set(key, value, ttlSeconds?)`, `del(key)`, plus existing rate-limiting ops; `createServer(authRouter?, redis)` — Express app factory

## File Changes

- `backend/src/infrastructure/redis.ts` (modified) — add `get`/`set`/`del` to `RedisLike`/`RedisClient`; implement in `StubbedRedis`
- `backend/src/app.ts` (modified) — `createServer(authRouter?, redis = RedisClient.createNull())`
- `backend/src/index.ts` (modified) — create real client from `REDIS_URL` (or null stub); inject into `createServer`
- `backend/src/__tests__/redis.test.ts` (modified) — add get/set/del tests on stub + delegation (red first)
- `backend/.env.example` (modified) — add `REDIS_URL`
- `docker-compose.yml` (modified) — backend env `REDIS_URL: redis://opsx-redis:6379`
- `backend/package.json` (modified) — add `redis` dependency

## Risks, Migration & Rollback

- Risks: `redis` client structural typing vs `RedisLike` (tsc build); auth route tests pass `authRouter` positionally first (mitigated by param order); stub TTL parity with real Redis (unit tests only, accepted)
- Migration: none (no schema changes); set `REDIS_URL` in production env
- Rollback: revert `createServer` signature, remove `redis` dependency, restore `createNull()` in app.ts

## Mutation testing (scoped to this design.md target)

- Runner: stryker (backend/stryker.conf.mjs)
- Threshold: 80% mutants killed
- Mutants written: backend/src/__tests__/redis.test.ts (red — not yet implemented)
- Result: red (pending) at <date>

## UI/design pages (lazy ui-ux-pro-max)

- Applies: no — backend infrastructure only, no rendered UI pages
- ui-ux-pro-max: not required

## Coaching

- habit-hooks: clean at <date>
- habit-hooks-review (fresh sub-agent): clean at <date>

## Links

- apply: openspec/changes/redis-integration-20270102/ (pending)
