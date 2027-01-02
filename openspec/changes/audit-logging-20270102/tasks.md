# Tasks: Audit logging (audit-logging-20270102)

## Status: proposed

## Source

- design.md: openspec/changes/audit-logging-20270102/design.md

## TG1 — Audit emitter foundation (GREEN)

- [ ] 1.1 Write failing test: AuditEmitter.create() emits structured JSON — red (vitest)
- [ ] 1.2 Implement AuditEmitter with create()/createNull() — green (vitest)
- [ ] 1.3 Verify: tsc + eslint clean — commit

## TG2 — Auth controller audit events (GREEN)

- [ ] 2.1 Write failing test: login/logout/register/password-reset emit audit events — red
- [ ] 2.2 Implement audit calls in auth.controller.ts — green
- [ ] 2.3 Verify: tsc + vitest green — commit

## TG3 — RBAC + rate-limit audit events (GREEN)

- [ ] 3.1 Write failing test: RBAC grant/revoke/create/update/delete emit audit events — red
- [ ] 3.2 Write failing test: rate-limit 429 emits audit.exceeded — red
- [ ] 3.3 Implement audit calls in rbac.controller.ts and rate-limit.ts — green
- [ ] 3.4 Verify: tsc + vitest green — commit

## TG4 — Validation gate

- [ ] 4.1 tsc clean — Verify: tsc --noEmit
- [ ] 4.2 eslint --max-warnings 0 clean — Verify: eslint
- [ ] 4.3 habit-hooks check — Verify: clean (exit 0); snooze.json {}
- [ ] 4.4 stryker mutation ≥ 80% — Verify: on design.md targets
- [ ] 4.5 All vitest tests green — Verify: full backend suite
- [ ] 4.6 habit-hooks-review sub-agent — Verify: CLEAN verdict
- [ ] 4.7 Commit with semantic-commits prefix feat(audit): — green commit
- [ ] 4.8 Deploy gate: human integrates and deploys to dev — awaiting human deploy

## Last applied commit

- none

## Mutation gate result

- pending
