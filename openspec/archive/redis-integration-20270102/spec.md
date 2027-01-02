# Redis Integration Specification

## Status

specified

## Source

- proposal.md: openspec/changes/redis-integration-20270102/proposal.md (approved)

## Purpose

Define the public contracts and interfaces for wiring a real Redis connection into the backend and exposing a data-caching API (`get`/`set`/`del`) on `RedisClient`, so rate limiting and future caching use shared Redis state instead of an in-memory stub.

## Requirements

### Requirement: real Redis connection wiring

The system SHALL create a real Redis client from `process.env.REDIS_URL` during backend bootstrap and inject it into `createServer`, falling back to `RedisClient.createNull()` when `REDIS_URL` is unset so the app starts and serves traffic without Redis.

#### Scenario: Happy path — REDIS_URL set

- **GIVEN** `REDIS_URL` is set in the backend environment
- **WHEN** the backend bootstraps
- **THEN** a real Redis client is created and passed to `createServer`; `createServer` uses it for rate limiting and caching

#### Scenario: Failure case — REDIS_URL unset

- **GIVEN** `REDIS_URL` is not set
- **WHEN** the backend bootstraps
- **THEN** `createServer` uses `RedisClient.createNull()` and the app starts without crashing; rate limiting fails open per-request

### Requirement: data-caching API on RedisClient

The system SHALL expose `get(key)`, `set(key, value, ttlSeconds?)`, and `del(key)` on `RedisClient` for data caching, backed by an in-memory `StubbedRedis` so all tests stay offline (Nullables pattern; no `vi.mock`, no live Redis).

#### Scenario: Happy path — set then get

- **GIVEN** a RedisClient backed by the in-memory stub
- **WHEN** `set("k", "v")` then `get("k")` is called
- **THEN** `get("k")` returns `"v"`

#### Scenario: Edge case — TTL expiry

- **GIVEN** a RedisClient backed by the in-memory stub
- **WHEN** `set("k", "v", 1)` then `get("k")` after TTL elapses
- **THEN** `get("k")` returns `null`

#### Scenario: Failure case — missing key

- **GIVEN** a RedisClient backed by the in-memory stub
- **WHEN** `get("missing")` is called
- **THEN** `get("missing")` returns `null`

## Contracts / interfaces

- `RedisClient.create(realClient): RedisClient` — wraps a real redis-package client
- `RedisClient.createNull(): RedisClient` — wraps an embedded in-memory `StubbedRedis` (production code, not test files)
- `RedisLike` interface: `zadd`, `zremrangebyscore`, `zcard`, `expire`, `eval` (existing rate-limiting ops) plus `get(key): Promise<string|null>`, `set(key, value, ttlSeconds?): Promise<void>`, `del(key): Promise<number>`
- `createServer(authRouter?: Router, redis: RedisClient = RedisClient.createNull()): Application` — redis injected, defaults to null stub
- Env: `REDIS_URL` (plain process.env; dev `redis://localhost:6379`, compose `redis://opsx-redis:6379`)
- Fail-open: app never crashes on Redis down; caching wraps get/set in try/catch → cache miss on error; rate limiter already fails open per-request
- `/health` stays `{ status: "ok" }` — no Redis dependency

## Out of scope

- Per-route or per-endpoint caching
- Cache invalidation / eviction strategies beyond `del` and `ttlSeconds`
- Redis cluster, sentinel, or TLS
- Live-Redis integration tests
- Fail-closed startup mode
- UI or observability dashboards

## Links

- design.md: openspec/changes/redis-integration-20270102/design.md (pending)
