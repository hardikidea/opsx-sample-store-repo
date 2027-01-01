# Proposal: openspec-flux schema v1

## Status

approved

## One-line summary

Define the openspec-flux schema: a minimal, stage-gated flow (proposal -> specs -> design -> apply -> archive) with habit-hooks coaching and scoped mutation testing.

## Problem

The control plane and execution plane lack a shared, machine-readable schema defining the openspec-flux stage flow, artifact budgets, skill gating, and enforcement rules. Each repo interprets the flow independently.

## Proposed change

Add `schemas/openspec-flux/schema.yaml` defining stages, artifacts, budgets, required/optional skills per stage, entry/exit guards, mutation testing scope, lazy skill gating, coaching, and projection rules. Add `schemas/openspec-flux/templates/` with proposal.md, spec.md, design.md, tasks.md templates. Add `rules/core.md` with governance rules.

## Scope (in / out)

- In: `schemas/openspec-flux/schema.yaml`, `schemas/openspec-flux/templates/`, `rules/core.md`.
- Out: application code, runtime implementation, CI workflow details.

## Budgets

- proposal.md lines: 40 (max 150)

## Acceptance criteria

- [ ] One behavior, end to end
- [ ] Tests written first (red) for the seam
- [ ] No unrelated refactors bundled

## Approval

- Control plane PR: merged
- Approved by: owner at 2027-01-01
