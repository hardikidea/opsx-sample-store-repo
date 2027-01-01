# Proposal: Rate limiting — throttling middleware

## Status

proposed

## One-line summary

Add IP-based sliding window rate limiting to the Express backend, with shared state in Redis for multi-instance deployments.

## Problem

The backend has no rate limiting. A single client can flood the API with unlimited requests, risking resource exhaustion and noisy-neighbor issues across instances behind a load balancer.

## Proposed change

Add a global Express middleware that rate limits by client IP (x-forwarded-for, falling back to req.ip) using a sliding window log stored in Redis. When a client exceeds the configured limit, return HTTP 429 with Retry-After. Every response includes X-RateLimit-Limit, X-RateLimit-Remaining, and X-RateLimit-Reset headers. Limit and window size are configurable via env (global defaults only). The middleware mounts on all routes via app.use(); /health and / are exempt.

## Scope (in / out)

- In: rate-limit middleware, Redis client wrapper (create/createNull), env configuration, vitest tests, /health and / exemption
- Out: per-route overrides, per-client tiers, Redis cluster, UI, fail-closed mode

## Budgets

- proposal.md lines: 37 (max 150)

## Acceptance criteria

- [ ] One behavior, end to end
- [ ] Tests written first (red) for the seam
- [ ] No unrelated refactors bundled

## Approval

- Control plane PR: <link>
- Approved by: <owner> at <date>
