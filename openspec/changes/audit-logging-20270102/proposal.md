# Proposal: Audit logging — structured JSON audit trail

## Status

proposed

## One-line summary

Emit structured JSON audit records for security-relevant backend events through the existing Winston Logger into the rotating app log file.

## Problem

The backend emits no audit trail. Security-relevant actions (login, logout, RBAC changes, password resets, rate-limit 429s) leave no persistent record, failing compliance requirements for traceability and forensics.

## Proposed change

Add an audit event emitter that writes structured JSON lines via `Logger` into `logs/app.log`. Events: login, logout, register, password reset/request, MFA enroll/verify, RBAC grant/revoke, role/permission create/update/delete, rate-limit 429s. No new storage, no tamper-evidence, no correlation IDs, no read API — log file only. Writes are fail-safe (Logger never throws).

## Scope (in / out)

- In: audit event interface, emitter, controller/middleware call sites, vitest tests, JSON log output
- Out: Prisma AuditLog table, tamper-evidence, correlation IDs, log read API, long-term retention beyond app log rotation

## Budgets

- proposal.md lines: ~45 (max 150)
- design.md lines: ~105 (max 250)

## Acceptance criteria

- [ ] One behavior, end to end
- [ ] Tests written first (red) for the seam
- [ ] No unrelated refactors bundled

## Approval

- Control plane PR: <link>
- Approved by: <owner> at <date>
