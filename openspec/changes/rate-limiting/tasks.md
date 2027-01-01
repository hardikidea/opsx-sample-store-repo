# Tasks: Rate limiting — throttling middleware

## Status

planned

## Source

- spec.md: openspec/changes/rate-limiting/spec.md (approved)
- design.md: openspec/changes/rate-limiting/design.md (approved)

Generated after `specs` and `design`. Tracked during `/opsx-flux-apply`; check off items with `- [x]` as they complete.
Keep tasks small enough to finish in one session, grouped by milestone with hierarchical numbering (1.1, 1.2, ...).
Include tests and documentation inside the milestone group that introduces the behavior — not in a separate catch-up phase.
Every task MUST state how it is verified (test, CLI command, or observable check).

Acceptance criteria (one automated test per criterion):

- [ ] AC1: request within limit returns 200 with X-RateLimit-Limit/Remaining/Reset headers — Verify: vitest `rate-limit.within-limit` passes
- [ ] AC2: request over limit returns 429 with Retry-After header — Verify: vitest `rate-limit.over-limit` passes
- [ ] AC3: sliding window shared across instances via Redis — Verify: vitest `rate-limit.shared-state` passes
- [ ] AC4: /health and / are exempt from rate limiting — Verify: vitest `rate-limit.exempt-routes` passes
- [ ] AC5: client IP extracted from x-forwarded-for with req.ip fallback — Verify: vitest `rate-limit.ip-extraction` passes
- [ ] AC6: fail open when Redis is unavailable — Verify: vitest `rate-limit.redis-down` passes
- [ ] AC7: env-configurable limit and window (RATE_LIMIT_MAX_REQUESTS, RATE_LIMIT_WINDOW_MS) — Verify: vitest `rate-limit.env-config` passes

## 1. Foundation & Interfaces

- [ ] 1.1 Add ioredis dependency to backend/package.json — Verify: `npm install` succeeds, `tsc --noEmit` passes — prerequisite: none
- [ ] 1.2 Create Redis client wrapper with create()/createNull() + embedded stub — Verify: `tsc --noEmit` passes — prerequisite: 1.1
- [ ] 1.3 Write failing tests for Redis wrapper — Verify: red (vitest) — prerequisite: 1.2
- [ ] 1.4 Implement Redis wrapper methods (zadd, zremrangebyscore, zcard, expire, ttl) — Verify: green (vitest) — prerequisite: 1.3

## 2. Core Behavior & Tests

- [ ] 2.1 Write failing tests for rate-limit middleware (sliding window check) — Verify: red (vitest) — prerequisite: 1.4
- [ ] 2.2 Implement rate-limit middleware factory — Verify: green (vitest) — prerequisite: 2.1
- [ ] 2.3 Write failing tests for IP extraction (x-forwarded-for, req.ip fallback) — Verify: red (vitest) — prerequisite: 2.2
- [ ] 2.4 Implement IP extraction — Verify: green (vitest) — prerequisite: 2.3
- [ ] 2.5 Write failing tests for response headers (X-RateLimit-*) — Verify: red (vitest) — prerequisite: 2.2
- [ ] 2.6 Implement header computation and injection — Verify: green (vitest) — prerequisite: 2.5
- [ ] 2.7 Write failing tests for 429 response with Retry-After — Verify: red (vitest) — prerequisite: 2.2
- [ ] 2.8 Implement 429 response path — Verify: green (vitest) — prerequisite: 2.7
- [ ] 2.9 Write failing tests for /health and / exemption — Verify: red (vitest) — prerequisite: 2.2
- [ ] 2.10 Implement route exemption in app.ts — Verify: green (vitest) — prerequisite: 2.9
- [ ] 2.11 Write failing tests for fail-open on Redis outage — Verify: red (vitest) — prerequisite: 2.2
- [ ] 2.12 Implement fail-open behavior — Verify: green (vitest) — prerequisite: 2.11
- [ ] 2.13 Write failing tests for env-configurable limit and window — Verify: red (vitest) — prerequisite: 2.2
- [ ] 2.14 Implement env config reading with defaults — Verify: green (vitest) — prerequisite: 2.13
- [ ] 2.15 Mount middleware globally in app.ts — Verify: integration test passes — prerequisite: 2.12, 2.14

## 3. Verification & Documentation

- [ ] 3.1 Verify all acceptance criteria against implementation — Verify: full vitest suite passes — prerequisite: 2.15
- [ ] 3.2 Run habit-hooks check — Verify: `habit-hooks check` clean — prerequisite: 3.1
- [ ] 3.3 Run mutation testing (stryker ≥80%) on design.md targets — Verify: mutants killed at threshold — prerequisite: 3.1
- [ ] 3.4 Commit with semantic-commits prefix — Verify: `git log --oneline -1` shows `feat(rate-limit):` prefix — prerequisite: 3.3

## Deploy gates

- REDIS_URL set in production env
- All acceptance criteria tests green
- Mutation testing ≥80%
