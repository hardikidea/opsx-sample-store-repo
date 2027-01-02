# Design: Runbooks — operational procedures

## Status

designed

## Source

- spec.md: openspec/changes/runbooks-20270102/spec.md (approved)

## Implementation boundary

Documentation only; Markdown files under `runbooks/`; no production code, no runtime behavior.

## Technical approach

- Format: Markdown with consistent sections (title, purpose, prerequisites, steps, verification, rollback, escalation, last-updated)
- Location: `runbooks/` at repo root
- Each runbook: prerequisites, steps, verification, rollback, escalation
- Review: runbooks reviewed alongside related code changes (e.g. backup runbook reviewed with backup code)

## Architecture Decisions

### Decision: Markdown in repo over external wiki

- Benefit: version-controlled, reviewable via PR, lives next to code
- Trade-off: no rich formatting, no access control beyond repo permissions

## File Changes

- `runbooks/README.md` (new) — runbook index
- `runbooks/backup-restore.md` (new)
- `runbooks/deploy.md` (new)
- `runbooks/incident-response.md` (new)
- `runbooks/redis-outage.md` (new)
- `runbooks/mysql-migration.md` (new)
- `runbooks/secret-rotation.md` (new)
- `runbooks/audit-log-rotation.md` (new)

## Risks, Migration & Rollback

- Risks: runbooks drift from actual implementation; stale commands
- Migration: none
- Rollback: delete runbooks directory

## Mutation testing

- N/A — documentation only, no TS runtime logic

## UI/design pages (lazy ui-ux-pro-max)

- Applies: no
- ui-ux-pro-max: not required

## Coaching

- habit-hooks: clean
- habit-hooks-review: pending

## Links

- apply: openspec/changes/runbooks-20270102/ (pending)
