# Design: security-headers

## Status
designed

## Source
- spec.md: openspec/changes/security-headers-20270101/spec.md (specified)

## Implementation boundary

Express backend response-header middleware in `backend/src/middleware/security-headers.ts`, wired into `backend/src/app.ts` as the outermost middleware.

## Technical Approach

Use the `helmet` npm package for CSP and standard security headers (HSTS, nosniff, referrer-policy, frameguard, etc.) and the `cors` npm package for CORS. Configure both via `process.env` (`NODE_ENV`, `CORS_ORIGINS`) following the existing `HttpsGuard` pattern. Middleware is placed first in `app.ts`, before `express.json()` and `rateLimit`, applying to all paths including `/` and `/health`.

## Architecture Decisions

### Decision: helmet + cors packages over custom res.setHeader() middleware

- Primary benefit: helmet handles CSP parsing and browser quirks; cors handles preflight (OPTIONS) and origin reflection correctly
- Trade-off: two new runtime dependencies add supply-chain surface
- Compatibility: both are maintained, widely used, and pinned via package-lock.json

### Decision: process.env directly over dedicated config module

- Primary benefit: consistent with existing `HttpsGuard` pattern in `backend/src/https-guard.ts`
- Trade-off: no centralized validation; errors surface at middleware creation time
- Compatibility: follows repo convention for env-driven configuration

### Decision: dev Vite server exempt

- Primary benefit: avoids CSP conflicts with Vite HMR during development
- Trade-off: dev frontend served without security headers (acceptable per requirement)
- Compatibility: backend serves frontend build in production; CSP header covers it

## Data Flow & Interfaces

```text
<HTTP Request>
       │
       ▼
securityHeaders() ───► Helmet sets CSP + security headers
       │
       ▼
cors() ───────────────► Sets CORS headers (origin, methods, credentials)
       │
       ▼
express.json() ───────► Body parsing
       │
       ▼
rateLimit() ─────────► Rate limiting
       │
       ▼
<Route Handler / Error Handler>
```

- **Key Interfaces / Contracts:** `securityHeaders()` — Express middleware factory, no arguments, returns `(req, res, next) => void`

## File Changes

- `backend/src/middleware/security-headers.ts` (new) — security-headers middleware using helmet + cors
- `backend/src/app.ts` (modified) — wires `securityHeaders()` as first middleware
- `backend/package.json` (modified) — adds `helmet` and `cors` dependencies
- `backend/package-lock.json` (modified) — lockfile update for new dependencies

## Risks, Migration & Rollback

- **Risks / Edge Cases:** strict CSP (`script-src 'self'`) may break frontend if inline scripts exist; dev CSP leaking to prod if `NODE_ENV` misconfigured; CORS rejecting legitimate origins if `CORS_ORIGINS` incomplete
- **Migration / Rollback:** remove `securityHeaders()` from `app.ts` and uninstall `helmet`/`cors`; no data migration needed

## Mutation testing (scoped to this design.md target)

- Runner: stryker (see backend/stryker.conf.mjs)
- Threshold: 80% mutants killed
- Mutants written: during apply stage (TDD red/green/refactor)
- Result: passed at 2027-01-01 (91.18% ≥ 80%, `backend/src/middleware/security-headers.ts`)

## UI/design pages (lazy ui-ux-pro-max)

- Applies: no — backend-only change, no rendered UI pages
- ui-ux-pro-max: not required

## Coaching
- habit-hooks: clean at 2027-01-01 (apply stage)
- habit-hooks-review (fresh sub-agent): clean at 2027-01-01 (apply stage)

## Approval
- Control plane PR: pending
- Approved by: <owner> at <date>

## Links
- apply: openspec/changes/security-headers-20270101/ (pending)
