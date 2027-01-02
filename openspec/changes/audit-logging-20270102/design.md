# Design: Audit logging — structured JSON audit trail

## Status

designed

## Source

- spec.md: openspec/changes/audit-logging-20270102/spec.md (approved)

## Implementation boundary

Backend audit emitter + call sites in auth controllers and rate-limit middleware; writes structured JSON via existing Winston Logger to `logs/app.log`.

## Technical approach

- Stack: Express 5, TypeScript strict, Winston (existing dependency), vitest + stryker
- Emitter: `AuditEmitter` class with `emit(event: AuditEvent): void`; wraps `Logger.info(JSON.stringify(event))`; never throws
- Nullables: `create()` / `createNull()` with embedded no-op stub in production code; no vi.mock in tests
- Call sites: auth controller methods (register, login, logout, password reset, MFA), RBAC controllers (role/permission CRUD, grants/revokes), rate-limit middleware on 429
- Fail-safe: emitter swallows all errors; logging failure never breaks the request
- PII guard: no passwords, tokens, or secrets in metadata

## Architecture Decisions

### Decision: log file over database table

- Benefit: no Prisma schema migration, no new table, works with existing log rotation
- Trade-off: no structured query API; auditors grep/search files

### Decision: fail-safe emitter

- Benefit: audit logging never becomes a failure path for user requests
- Trade-off: events may be silently dropped on logger failure

## Data Flow & Interfaces

```text
Auth controller / RBAC controller / rate-limit middleware
        │
        ▼
AuditEmitter.emit(AuditEvent) ─────► Logger.info(JSON) ─────► logs/app.log
```

- Key Interfaces / Contracts: `AuditEvent`, `AuditEmitter` (spec.md)

## File Changes

- `src/audit/audit-emitter.ts` (new) — AuditEmitter with create()/createNull()
- `src/audit/__tests__/audit-emitter.test.ts` (new) — vitest tests written first (red)
- `src/auth/controllers/auth.controller.ts` (modified) — emit audit events
- `src/auth/controllers/rbac.controller.ts` (modified) — emit audit events
- `src/middleware/rate-limit.ts` (modified) — emit rate-limit.exceeded on 429

## Risks, Migration & Rollback

- Risks: PII leakage if metadata includes secrets; high event volume on busy systems; log rotation may delete records before retention need
- Migration: none (no schema changes)
- Rollback: remove emitter and call sites, revert modified files

## Mutation testing (scoped to this design.md target)

- Runner: stryker (backend/stryker.conf.mjs)
- Threshold: 80% mutants killed
- Mutants written: red (not yet implemented)
- Targets: emitter emit logic, fail-safe behavior, event construction

## UI/design pages (lazy ui-ux-pro-max)

- Applies: no — backend logging only, no rendered UI pages
- ui-ux-pro-max: not required

## Coaching

- habit-hooks: clean
- habit-hooks-review: pending

## Links

- apply: openspec/changes/audit-logging-20270102/ (pending)
