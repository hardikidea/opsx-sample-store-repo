# Tasks: JWT authentication

## Status

planned

## Source

- spec.md: specs/spec.md (approved)
- design.md: specs/design.md (approved)

Acceptance criteria (one automated test per criterion):

- [x] AC1: login with valid credentials issues accessToken + refreshToken — Verify: vitest `auth.login.issues-tokens` passes — commit 402b6bf
- [x] AC2: login without MFA code for MFA-enforced user returns mfaRequired — Verify: vitest `auth.login.mfa-required` passes — commit de8382b
- [x] AC3: invalid credentials return HTTP 401, no tokens issued — Verify: vitest `auth.login.invalid-credentials` passes — commit de8382b
- [x] AC4: valid refresh token rotates to new accessToken + refreshToken — Verify: vitest `auth.refresh.rotates-token` passes — commit 402b6bf
- [x] AC5: reused refresh token revokes entire family, returns HTTP 401 — Verify: vitest `auth.refresh.revoked-family` passes — commit 402b6bf
- [x] AC6: refresh token past 1 day returns HTTP 401, requires re-auth — Verify: vitest `auth.refresh.expired-token` passes — commit de8382b
- [x] AC7: registration with unique email creates user with Argon2id hash — Verify: vitest `auth.register.unique-email` passes — commit 402b6bf
- [x] AC8: duplicate email registration returns HTTP 409 — Verify: vitest `auth.register.duplicate-email` passes — commit 402b6bf
- [x] AC9: password reset request issues single-use 15-minute token — Verify: vitest `auth.reset.request-issues-token` passes — commit 402b6bf
- [x] AC10: expired/used reset token returns HTTP 401, password unchanged — Verify: vitest `auth.confirm.invalid-token` passes — commit 402b6bf
- [x] AC11: MFA enroll stores secret and issues recovery codes — Verify: vitest `auth.mfa.enroll` passes — commit 402b6bf
- [x] AC12: invalid TOTP code returns HTTP 401, lockout after 5 failures — Verify: vitest `auth.mfa.invalid-code-lockout` passes — commit de8382b
- [x] AC13: requireAuth middleware rejects missing/invalid Bearer token — Verify: vitest `auth.middleware.require-auth` passes — commit de8382b
- [x] AC14: requireRole middleware grants admin, denies user on admin route — Verify: vitest `auth.middleware.require-role` passes — commit de8382b
- [x] AC15: requireMfa middleware blocks unverified MFA user — Verify: vitest `auth.middleware.require-mfa` passes — commit de8382b
- [x] AC16: password reset revokes all existing sessions/refresh tokens — Verify: vitest `auth.reset.revokes-sessions` passes — commit 402b6bf
- [x] AC17: app fails to start in production without FORCE_HTTPS — Verify: vitest `auth.https.production-guard` passes — commit d87ba08

## 1. Foundation & Interfaces

- [ ] 1.1 Add Prisma models: User, RefreshToken, MfaSecret — Verify: `prisma migrate dev` creates tables
- [ ] 1.2 Configure environment variables (JWT_SECRET, FORCE_HTTPS, ARGON2_COST) — Verify: `tsc --noEmit` passes, env validation loads
- [ ] 1.3 Scaffold `src/auth/` directory structure (routes, controllers, services, middleware, **tests**) — Verify: `ls src/auth/` matches design file list

## 2. Core Behavior & Tests (TDD red first)

- [ ] 2.1 Write failing test for token service issue/verify/rotate — Verify: test fails before implementation (red)
- [ ] 2.2 Implement token service: JWT sign/verify, refresh token hash, rotation — Verify: token service tests pass (green)
- [ ] 2.3 Write failing test for user service register/login/password reset — Verify: test fails before implementation (red)
- [ ] 2.4 Implement user service: Argon2id hash, validate password, reset flow — Verify: user service tests pass (green)
- [ ] 2.5 Write failing test for MFA service enroll/verify/lockout — Verify: test fails before implementation (red)
- [ ] 2.6 Implement MFA service: TOTP secret, verify, recovery codes, failed count — Verify: MFA service tests pass (green)
- [ ] 2.7 Write failing test for auth controllers (register, login, refresh, reset, me) — Verify: test fails before implementation (red)
- [ ] 2.8 Implement auth controllers with route wiring — Verify: controller tests pass (green)
- [ ] 2.9 Write failing test for middleware: requireAuth, requireRole, requireMfa — Verify: test fails before implementation (red)
- [ ] 2.10 Implement middleware: Bearer validation, role check, MFA flag check — Verify: middleware tests pass (green)
- [x] 2.11 Add edge-case and error-handling tests from spec.md scenarios — Verify: negative/boundary tests pass — commit de8382b

## 3. Verification & Gates

- [x] 3.1 Verify all spec.md acceptance criteria against implementation — Verify: full vitest suite passes — commit de8382b
- [x] 3.2 Run habit-hooks check — Verify: `habit-hooks check` clean — commit de8382b
- [x] 3.3 Run mutation testing (stryker ≥80%) on design.md targets — Verify: mutants killed at threshold — commit de8382b
- [x] 3.4 HTTPS production guard verified — Verify: app fails to start without FORCE_HTTPS in production — commit d87ba08
- [x] 3.5 Commit with semantic-commits prefix — Verify: `git log --oneline -1` shows `feat(auth):` prefix — commit de8382b

## Deploy gates

- Prisma migration applied before deploy
- JWT_SECRET set in production env
- FORCE_HTTPS set in production env
- All acceptance criteria tests green
- Mutation testing ≥80%
