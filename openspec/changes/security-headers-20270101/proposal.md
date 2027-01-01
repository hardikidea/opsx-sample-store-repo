# Proposal: security-headers

## Status
proposed

## One-line summary
Add Helmet CSP/CORS security-headers middleware to the Express backend.

## Problem
The backend Express app (`backend/src/app.ts`) sets no security headers. Responses lack Content-Security-Policy, CORS, HSTS, and X-Content-Type-Options headers, leaving the service exposed to cross-site scripting, cross-origin misuse, and MIME-type sniffing attacks.

## Proposed change
Add a security-headers middleware as the first (outermost) layer in `backend/src/app.ts`, before `express.json()` and `rateLimit`, applying to all paths including `/` and `/health`. Use the `helmet` npm package for CSP and standard security headers, and the `cors` npm package for CORS. Configure both via `process.env` (`NODE_ENV`, `CORS_ORIGINS`) following the existing `HttpsGuard` pattern.

## Scope (in / out)
- In: backend security-headers middleware (CSP, CORS, HSTS, nosniff, referrer-policy, frameguard), `backend/src/app.ts` middleware wiring, `backend/package.json` dependency additions, sociable tests at the Express seam.
- Out: frontend code changes (CSP delivered via backend header), Vite dev server (exempt), e2e tests.

## Budgets
- proposal.md lines: 48 (max 150)

## Acceptance criteria
- [ ] Every response carries CSP, CORS, HSTS (prod), nosniff headers
- [ ] Tests written first (red) for the middleware seam
- [ ] No unrelated refactors bundled

## Approval
- Control plane PR: pending
- Approved by: <owner> at <date>
