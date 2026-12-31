# JWT Authentication Specification

## Status

specified

## Source

- proposal.md: specs/proposal.md (approved)

## Purpose

Define the public contracts and interfaces for JWT authentication: issue/verify/rotate tokens, register users, authenticate with password + optional MFA, reset passwords, and enforce RBAC on routes.

## Requirements

### Requirement: issue access and refresh tokens on login

The system SHALL issue a signed JWT access token (8h lifetime) and a refresh token (1-day max) upon successful password authentication.

#### Scenario: Happy path — valid credentials

- **GIVEN** a registered user with correct email and password
- **WHEN** POST /auth/login with valid credentials
- **THEN** response includes accessToken and refreshToken
- **AND** accessToken is a signed JWT expiring in 8 hours

#### Scenario: Edge case — MFA required user without MFA code

- **GIVEN** a user with MFA enrolled and enforced
- **WHEN** POST /auth/login with valid credentials but no MFA code
- **THEN** response indicates mfaRequired with no accessToken issued
- **AND** no session is established

#### Scenario: Failure case — invalid credentials

- **GIVEN** an unregistered email or wrong password
- **WHEN** POST /auth/login is attempted
- **THEN** HTTP 401 with error "invalid credentials"
- **AND** no tokens are issued

### Requirement: rotate refresh token on each use

The system SHALL issue a new refresh token on each successful refresh and revoke the previous one.

#### Scenario: Happy path — valid refresh token

- **GIVEN** a valid unexpired refresh token
- **WHEN** POST /auth/refresh with that token
- **THEN** response includes new accessToken and new refreshToken
- **AND** previous refresh token is revoked

#### Scenario: Failure case — reused refresh token

- **GIVEN** a refresh token already used once
- **WHEN** POST /auth/refresh with that token again
- **THEN** HTTP 401 with error "token revoked"
- **AND** entire token family is revoked

#### Scenario: Failure case — expired refresh token (past 1 day)

- **GIVEN** a refresh token older than 1 day
- **WHEN** POST /auth/refresh is attempted
- **THEN** HTTP 401 with error "refresh token expired"
- **AND** client must re-authenticate with password

### Requirement: register a new user

The system SHALL create a user record with hashed password and optional MFA enrollment.

#### Scenario: Happy path — new unique email

- **GIVEN** a unique email and strong password
- **WHEN** POST /auth/register with valid payload
- **THEN** HTTP 201 with user id and email (no password hash returned)
- **AND** password is hashed with Argon2id before storage

#### Scenario: Failure case — duplicate email

- **GIVEN** an email already registered
- **WHEN** POST /auth/register with that email
- **THEN** HTTP 409 with error "email already registered"
- **AND** no user record is created or modified

### Requirement: password reset

The system SHALL issue a single-use, time-limited reset token delivered out of band.

#### Scenario: Happy path — valid reset flow

- **GIVEN** a registered email
- **WHEN** POST /auth/password-reset/request with that email
- **THEN** a reset token is generated (15-minute expiry, single-use)
- **AND** all existing sessions and refresh tokens for that user are revoked

#### Scenario: Failure case — expired or used reset token

- **GIVEN** a reset token past 15 minutes or already used
- **WHEN** POST /auth/password-reset/confirm with that token
- **THEN** HTTP 401 with error "reset token invalid or expired"
- **AND** password is not changed

### Requirement: MFA enroll and verify

The system SHALL support TOTP-based MFA enrollment and per-route MFA enforcement.

#### Scenario: Happy path — enroll MFA

- **GIVEN** an authenticated user without MFA
- **WHEN** POST /auth/mfa/enroll with valid TOTP setup
- **THEN** MFA secret is stored encrypted and recovery codes are issued
- **AND** user.mfa_enrolled is set to true

#### Scenario: Failure case — invalid TOTP code

- **GIVEN** an MFA enrollment or verification attempt
- **WHEN** an incorrect TOTP code is submitted
- **THEN** HTTP 401 with error "invalid MFA code"
- **AND** after 5 failures, MFA is locked for 15 minutes

### Requirement: enforce RBAC on protected routes

The system SHALL restrict route access based on the user's role claim in the JWT.

#### Scenario: Constraint enforced — role-based access

- **GIVEN** a JWT with role claim "admin"
- **WHEN** a GET /admin-only route is called with that token
- **THEN** access is granted
- **AND** a JWT with role claim "user" receives HTTP 403

## Contracts / interfaces

- `POST /auth/register` — body: { email, password }; response: { user: { id, email } }
- `POST /auth/login` — body: { email, password, mfaCode? }; response: { accessToken, refreshToken, mfaRequired? }
- `POST /auth/refresh` — body: { refreshToken }; response: { accessToken, refreshToken }
- `POST /auth/password-reset/request` — body: { email }; response: { ok }
- `POST /auth/password-reset/confirm` — body: { token, newPassword }; response: { ok }
- `POST /auth/mfa/enroll` — body: { totpCode }; response: { recoveryCodes }
- `POST /auth/mfa/verify` — body: { totpCode }; response: { ok }
- `GET /auth/me` — requires valid accessToken; response: { user: { id, email, role, mfaEnrolled } }
- Middleware `requireAuth` — validates Bearer JWT, attaches user to request
- Middleware `requireRole(roles)` — checks user role against allowed list
- Middleware `requireMfa` — checks user.mfaVerified flag for MFA-enforced routes

## Out of scope

- Email delivery implementation (interface only)
- Social login / OAuth providers
- HTTP-only cookie transport
- Frontend UI components
- Session-based auth

## Links

- design.md: specs/design.md (pending)
