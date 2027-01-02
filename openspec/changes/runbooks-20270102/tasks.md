# Tasks: Runbooks (runbooks-20270102)

## Status: proposed

## Source

- design.md: openspec/changes/runbooks-20270102/design.md

## TG1 — Runbook authoring (GREEN)

- [ ] 1.1 Create runbooks/README.md index — Verify: file exists
- [ ] 1.2 Write runbooks/backup-restore.md — Verify: all sections present
- [ ] 1.3 Write runbooks/deploy.md — Verify: all sections present
- [ ] 1.4 Write runbooks/incident-response.md — Verify: all sections present
- [ ] 1.5 Write runbooks/redis-outage.md — Verify: all sections present
- [ ] 1.6 Write runbooks/mysql-migration.md — Verify: all sections present
- [ ] 1.7 Write runbooks/secret-rotation.md — Verify: all sections present
- [ ] 1.8 Write runbooks/audit-log-rotation.md — Verify: all sections present
- [ ] 1.9 Prettier + markdownlint clean — commit

## TG2 — Validation gate

- [ ] 2.1 Prettier check on runbooks/ — Verify: green
- [ ] 2.2 markdownlint — Verify: no errors
- [ ] 2.3 Commit with semantic-commits prefix docs(runbooks): — green commit
- [ ] 2.4 Deploy gate: human integrates and deploys to dev — awaiting human deploy

## Last applied commit

- none

## Mutation gate result

- N/A (documentation only)
