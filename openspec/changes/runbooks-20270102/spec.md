# Spec: Runbooks

## Runbook contract

Each runbook is a Markdown file with:

- title
- purpose
- prerequisites
- steps (numbered commands)
- verification (how to confirm success)
- rollback (how to undo)
- escalation (who to contact)
- last-updated date

## Runbook files

- runbooks/backup-restore.md
- runbooks/deploy.md
- runbooks/incident-response.md
- runbooks/redis-outage.md
- runbooks/mysql-migration.md
- runbooks/secret-rotation.md
- runbooks/audit-log-rotation.md
- runbooks/README.md (index)
