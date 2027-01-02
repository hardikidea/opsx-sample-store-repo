# Proposal: Runbooks — operational procedures

## Status

proposed

## One-line summary

Add Markdown runbooks for backup/restore, deploy, incident response, Redis outage, MySQL migration, secret rotation, and audit log rotation.

## Problem

Operational procedures exist only as tribal knowledge. On-call engineers lack step-by-step guidance for incidents, deployments, and routine maintenance, increasing MTTR and error risk.

## Proposed change

Add Markdown runbooks under `runbooks/` covering: backup/restore, deploy, incident response, Redis outage, MySQL migration, secret rotation, audit log rotation. Each runbook includes prerequisites, step-by-step commands, verification, rollback, and escalation contacts. No code changes; documentation only.

## Scope (in / out)

- In: Markdown runbooks, runbook index/README, verification steps
- Out: automation scripts, monitoring alerts, paging integration, runbook execution tooling

## Budgets

- proposal.md lines: ~35 (max 150)
- design.md lines: ~60 (max 250)

## Acceptance criteria

- [ ] One behavior, end to end
- [ ] No unrelated refactors bundled

## Approval

- Control plane PR: <link>
- Approved by: <owner> at <date>
