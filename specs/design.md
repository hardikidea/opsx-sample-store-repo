# Design: JWT authentication

## Status

designed

## Source

- spec.md: specs/spec.md (approved)

## Implementation boundary

`src/auth/` (controllers, routes, services, middleware) plus Prisma schema additions for User, RefreshToken, and MfaSecret tables. Auth boundary sits between HTTP transport and business logic; token issuance/verification are seams for TDD and mutation testing.

## Technical Approach

- Stack: Express 5, TypeScript strict, Prisma ORM, PostgreSQL, argon2 for password hashing, jsonwebtoken for JWT, otplib for TOTP, vitest + supertest for tests, stryker for mutation testing.
- Password: Argon2id via argon2 library; cost params default.
- JWT: access token signed with HS256, key from JWT_SECRET env, 8h TTL, `kid` header for rotation. Refresh token is an opaque random string stored hashed in DB.
- Refresh token rotation: each refresh issues a new token, revokes old, marks `used_at`. Family ID links parent/child; reuse revokes entire family.
- MFA: TOTP secret per user, encrypted at rest. Recovery codes single-use. `mfa_verified` flag on user set after successful MFA challenge within session.
- Rate limiting: in-memory sliding window per IP + per user for login and reset endpoints.
- HTTPS: app fails to start in production if FORCE_HTTPS not set.

## Data Model (Prisma)

```prisma
model User {
  id            String   @id @default(uuid())
  email         String   @unique
  passwordHash  String
  role          String   @default("user")
  mfaEnrolled   Boolean  @default(false)
  mfaSecret     String?  @unique
  mfaVerified   Boolean  @default(false)
  mfaLockedUntil DateTime?
  mfaFailedCount Int     @default(0)
  refreshTokens RefreshToken[]
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt
}

model RefreshToken {
  id        String   @id @default(uuid())
  tokenHash String   @unique
  userId    String
  user      User     @relation(fields: [userId], references: [id])
  familyId  String
  revokedAt DateTime?
  usedAt    DateTime?
  expiresAt DateTime
  createdAt DateTime @default(now())
}

model MfaSecret {
  id        String   @id @default(uuid())
  userId    String   @unique
  secret    String
  user      User     @relation(fields: [userId], references: [id])
}
```

## Architecture Decisions

### Decision: opaque refresh tokens (not JWT)

- Benefit: revocable immediately; no need for token blacklist
- Trade-off: DB lookup on every refresh

### Decision: HS256 over RS256

- Benefit: single service, no key management complexity
- Trade-off: key rotation requires re-signing all outstanding tokens

### Decision: Bearer header for all clients

- Benefit: uniform transport for browser, mobile, SPA, API
- Trade-off: client must store token safely (XSS exposure)

## File Changes

- `prisma/schema.prisma` — add User, RefreshToken, MfaSecret models
- `src/auth/routes.ts` — auth route definitions
- `src/auth/controllers/auth.controller.ts` — register, login, refresh, reset, me
- `src/auth/controllers/mfa.controller.ts` — enroll, verify
- `src/auth/services/token.service.ts` — issue, verify, rotate access/refresh tokens
- `src/auth/services/user.service.ts` — create user, validate password, reset password
- `src/auth/services/mfa.service.ts` — TOTP enroll, verify, recovery codes
- `src/auth/middleware/requireAuth.ts` — Bearer JWT validation
- `src/auth/middleware/requireRole.ts` — role-based access control
- `src/auth/middleware/requireMfa.ts` — MFA verification gate
- `src/auth/__tests__/` — vitest tests written first (red)

## Mutation testing (scoped to this design.md target)

- Runner: stryker (backend/stryker.conf.mjs)
- Threshold: 80% mutants killed
- Status: RED — mutation tests written but not yet run; no implementation exists yet
- Targets: token.service.ts issue/verify/rotate, user.service.ts validate/reset, mfa.service.ts verify, requireAuth/requireRole/requireMfa middleware
- Mutants planned: token expiry logic, hash comparison short-circuit, role check inversion, MFA flag skip, refresh token family revocation skip

## Risks, Migration & Rollback

- Risks: refresh token race under concurrency; MFA bypass if middleware order wrong; JWT secret committed to repo
- Migration: Prisma migration creates new tables; no existing data affected
- Rollback: revert Prisma migration, remove src/auth/, no data loss (tables can be dropped)

## UI/design pages (lazy ui-ux-pro-max)

- Applies: no — backend auth only, no rendered UI
- ui-ux-pro-max: not required

## Coaching

- habit-hooks: pending
- habit-hooks-review: pending

## Links

- apply: artifacts/changes/<change-id>/ (pending)
