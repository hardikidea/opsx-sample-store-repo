# Proposal: Multi-environment promotion — env parity and drift detection

## Status

proposed

## One-line summary

Add a script and CI step for env parity checks (dev/staging/prod), promotion gates between environments, and config drift detection.

## Problem

There is no mechanism to verify environment parity or detect config drift across dev, staging, and production. Misconfigured environments cause incidents that could be caught pre-deployment.

## Proposed change

Add a promotion script that checks env parity across environments, enforces promotion gates (dev → staging → prod), and detects config drift against a committed baseline. Wire the script into CI as a step. Env vars, promotion gates, and drift detection all covered. Exclusions supported for legitimate env-specific values.

## Scope (in / out)

- In: promotion script, CI step, env parity checks, drift detection, exclusions allowlist
- Out: actual deployment execution, canary/blue-green, secrets injection, CD pipeline

## Budgets

- proposal.md lines: ~40 (max 150)
- design.md lines: ~120 (max 250)

## Acceptance criteria

- [ ] One behavior, end to end
- [ ] Tests written first (red) for the seam
- [ ] No unrelated refactors bundled

## Approval

- Control plane PR: <link>
- Approved by: <owner> at <date>
