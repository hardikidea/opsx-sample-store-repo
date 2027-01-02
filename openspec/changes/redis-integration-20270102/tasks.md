# Tasks: Redis integration — real connection + data caching layer

## Status

planned

## Source

- spec.md: openspec/changes/redis-integration-20270102/spec.md (approved)
- design.md: openspec/changes/redis-integration-20270102/design.md (approved)

Generated after `specs` and `design`. Tracked during `/opsx-flux-apply`; check off items with `- [x]` as they complete.
Keep tasks small enough to finish in one session, grouped by milestone with hierarchical numbering (1.1, 1.2, ...).
Include tests and documentation inside the milestone group that introduces the behavior — not in a separate catch-up phase.
Every task MUST state how it is verified (test, CLI command, or observable check).

Acceptance criteria (one automated test per criterion):

- [ ] AC1: real Redis client created when REDIS_URL set, null stub otherwise — Verify: vitest `redis.bootstrap.client-selection` passes
- [ ] AC2: RedisClient get/set/del on in-memory stub — Verify: vitest `redis.get-set-del` passes
- [ ] AC3: RedisClient delegates get/set/del to wrapped real client — Verify: vitest `redis.delegation` passes
- [ ] AC4: createServer() and createServer(authRouter) still work (redis defaults to null stub) — Verify: vitest `health.test.ts` + auth route tests pass
- [ ] AC5: app starts without REDIS_URL (fail-open, no crash) — Verify: backend starts with REDIS_URL unset
- [ ] AC6: rate limiter fails open when Redis unavailable — Verify: vitest `rate-limit.redis-down` passes
- [ ] AC7: tsc clean, eslint clean, mutation ≥80% on design.md targets — Verify: `tsc`, `eslint --max-warnings 0`, stryker pass

## TG1 — Foundation & Interfaces (prerequisite: none)

- [ ] 1.1 Add `redis` dependency to backend/package.json — Verify: `npm install` succeeds — prerequisite: none
- [ ] 1.2 Extend `RedisLike` + `RedisClient` with `get`/`set`/`del` — Verify: `tsc --noEmit` passes — prerequisite: 1.1
- [ ] 1.3 Write failing tests for get/set/del on stub + delegation — Verify: red (vitest) — prerequisite: 1.2
- [ ] 1.4 Implement get/set/del in `StubbedRedis` (Map + TTL) — Verify: green (vitest) — prerequisite: 1.3

## TG2 — Wiring & Bootstrap (prerequisite: TG1)

- [ ] 2.1 Write failing test: createServer() defaults to null stub — Verify: red (vitest) — prerequisite: 1.4
- [ ] 2.2 Update `createServer(authRouter?, redis = RedisClient.createNull())` — Verify: green (vitest) — prerequisite: 2.1
- [ ] 2.3 Write failing test: bootstrap creates real client when REDIS_URL set — Verify: red (vitest) — prerequisite: 2.2
- [ ] 2.4 Implement client creation in index.ts (REDIS_URL or null stub) — Verify: green (vitest) + app starts — prerequisite: 2.3
- [ ] 2.5 Add `REDIS_URL` to `.env.example` and docker-compose backend env — Verify: `docker compose config` parses — prerequisite: 2.4

## TG3 — Verification & Release (prerequisite: TG2)

- [ ] 3.1 Verify all acceptance criteria against implementation — Verify: full backend vitest suite green — prerequisite: 2.5
- [ ] 3.2 Run tsc + eslint — Verify: `tsc` clean, `eslint --max-warnings 0` clean — prerequisite: 3.1
- [ ] 3.3 Run habit-hooks check — Verify: clean — prerequisite: 3.2
- [ ] 3.4 Run mutation testing (stryker ≥80%) on design.md targets — Verify: mutants killed at threshold — prerequisite: 3.2
- [ ] 3.5 Commit with semantic-commits prefix — Verify: `git log --oneline -1` shows `feat(redis):` — prerequisite: 3.4

## Deploy gates

- REDIS_URL set in production env
- All acceptance criteria tests green
- Mutation testing ≥80%
