# Security Headers Specification

## Status
specified

## Source
- proposal.md: openspec/changes/security-headers-20270101/proposal.md (proposed)

## Purpose
Define the security-headers capability: HTTP response headers (CSP, CORS, HSTS, nosniff, referrer-policy, frameguard) applied by the Express backend to protect against XSS, cross-origin misuse, MIME sniffing, and clickjacking.

## Requirements

### Requirement: CSP header

The system SHALL set a Content-Security-Policy header on every HTTP response.

#### Scenario: Happy path — strict CSP in production

- **GIVEN** `NODE_ENV=production` and `CORS_ORIGINS=https://app.example.com`
- **WHEN** the backend serves any HTTP response
- **THEN** the response includes `Content-Security-Policy` with `default-src 'self'`, `script-src 'self'`, `style-src 'self'`, `img-src 'self' data:`, `connect-src 'self' https://app.example.com`, `font-src 'self'`, `object-src 'none'`, `base-uri 'self'`, `frame-ancestors 'none'`

#### Scenario: Edge case — relaxed CSP in development

- **GIVEN** `NODE_ENV=development`
- **WHEN** the backend serves any HTTP response
- **THEN** the response includes `Content-Security-Policy` with `script-src 'self' 'unsafe-eval'` and `connect-src` including `ws://localhost:5173` and `http://localhost:5173`
- **AND** `strict-transport-security` is NOT present

#### Scenario: Failure case — missing production origin

- **GIVEN** `NODE_ENV=production` and `CORS_ORIGINS` is unset
- **WHEN** the backend starts
- **THEN** the startup fails with a configuration error

### Requirement: CORS headers

The system SHALL set CORS headers on every HTTP response.

#### Scenario: Happy path — allowed origin

- **GIVEN** `NODE_ENV=production`, `CORS_ORIGINS=https://app.example.com`, credentials enabled
- **WHEN** a request originates from `https://app.example.com`
- **THEN** the response includes `Access-Control-Allow-Origin: https://app.example.com` and `Access-Control-Allow-Credentials: true`

#### Scenario: Edge case — disallowed origin

- **GIVEN** `NODE_ENV=production`, `CORS_ORIGINS=https://app.example.com`
- **WHEN** a request originates from `https://evil.example.com`
- **THEN** the response does NOT include `Access-Control-Allow-Origin` matching the request origin

### Requirement: Security headers

The system SHALL set standard security headers on every response.

#### Scenario: Constraint enforced

- **GIVEN** any HTTP response from the backend
- **THEN** the response includes `X-Content-Type-Options: nosniff`, `Referrer-Policy`, and `X-Frame-Options`
- **AND** `strict-transport-security` is present only when `NODE_ENV=production`

## Contracts / interfaces

- `backend/src/middleware/security-headers.ts` — Express middleware factory exporting `securityHeaders()` returning `(req, res, next) => void`
- `backend/src/app.ts` — wires `securityHeaders()` as first middleware before `express.json()` and `rateLimit`
- `backend/package.json` — adds `helmet` and `cors` dependencies

## Out of scope

- Frontend source code changes
- Vite dev server security headers
- e2e test coverage

## Approval
- Control plane PR: pending
- Approved by: <owner> at <date>

## Links
- design.md: openspec/changes/security-headers-20270101/design.md (pending)
