# Proposal: Redis integration — real connection + data caching layer

## Status

proposed

## One-line summary

Wire a real Redis connection into the backend (replacing the `createNull()` stub) and add a data-caching API (`get`/`set`/`del`) on `RedisClient`, backed by plain `process.env.REDIS_URL`.

## Problem

`backend/src/app.ts` wires `RedisClient.createNull()` — an in-memory stub — so the existing rate limiter never reaches real Redis, and there is no data-caching API for cross-request or cross-instance shared state. The `redis:7-alpine` service already runs in docker-compose and the backend depends on it, but no `REDIS_URL` is plumbed through.

## Proposed change

One vertical slice: connect a real Redis client (the `redis` package) created in `index.ts` bootstrap and injected into `createServer(authRouter?, redis)`; extend `RedisClient`/`RedisLike` with `get`, `set(key, value, ttlSeconds?)`, `del` with an in-memory `StubbedRedis` so all tests stay offline (Nullables pattern); add `REDIS_URL` to `.env.example` and docker-compose backend env; `/health` stays Redis-free (fail-open).

## Scope (in / out)

- In: real Redis connection wiring, `get`/`set`/`del` caching API on RedisClient, `REDIS_URL` env plumbing, redis dependency, offline stub tests, fail-open behavior
- Out: per-route caching, cache invalidation strategies, Redis cluster/sentinel, UI, live-Redis integration tests, fail-closed mode

## Budgets

- proposal.md lines: ~44 (max 150)

## Acceptance criteria

- [ ] One behavior, end to end: real Redis client created when REDIS_URL set, null stub otherwise
- [ ] Tests written first (red) for the seam: get/set/del on stub + delegation
- [ ] No unrelated refactors bundled

## Approval

- Control plane PR: <link>
- Approved by: <owner> at <date>
