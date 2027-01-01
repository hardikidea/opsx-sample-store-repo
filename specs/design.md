# Design: openspec-flux schema v1

## Status

approved

## Source

- spec.md: specs/spec.md (approved)

## Implementation boundary

The schema lives in `schemas/openspec-flux/schema.yaml` with templates in `schemas/openspec-flux/templates/`. Governance rules live in `rules/core.md`. Skills are synced at pinned SHAs via `manifest.yaml` and `lock.json`.

## Technical Approach

The openspec-flux schema is a YAML file defining five stages (proposal, specs, design, apply, archive), each with an artifact path, budget, required/optional skills, entry/exit guards. A local `bin/openspec` CLI validates the schema. Sync is driven by `scripts/sync.sh` which re-projects upstream skills at pinned SHAs and validates SKILL.md frontmatter and links.

## Architecture Decisions

### Decision: YAML schema over code-enforced flow

- Primary benefit: human-readable, easy to audit, no build step required
- Trade-off: enforcement relies on CI and pre-commit guards rather than runtime checks
- Compatibility: works with any YAML parser; no external runtime dependency

### Decision: pinned SHAs for all skill refs

- Primary benefit: deterministic, reproducible skill trees across environments
- Trade-off: requires manual bump process to pick up upstream changes
- Compatibility: no floating refs (branches/tags/HEAD) anywhere

### Decision: control plane is artifact-free

- Primary benefit: clean separation between governance and change artifacts
- Trade-off: execution plane holds all change artifacts under openspec/changes/<change-id>/
- Compatibility: CI drift check fails if openspec/changes/ or openspec/archive/ appears in control plane

## Data Flow & Interfaces

```text
<Proposal>
       │
       ▼
<Spec> ──► <Design> ──► <Apply (implementation)> ──► <Archive>
       │               │                         │
       ▼               ▼                         ▼
  contracts         mutation tests          archived artifact
  (interfaces only) (≥80% killed)           (change-id/)
```

- **Key Interfaces / Contracts:** `schema.yaml` — stage definitions; `rules/core.md` — governance; `lock.json` — pinned skill SHAs

## File Changes

- `schemas/openspec-flux/schema.yaml` (new) — openspec-flux stage schema
- `schemas/openspec-flux/templates/proposal.md` (new) — proposal template
- `schemas/openspec-flux/templates/spec.md` (new) — spec template
- `schemas/openspec-flux/templates/design.md` (new) — design template
- `schemas/openspec-flux/templates/tasks.md` (new) — tasks template
- `rules/core.md` (new) — governance rules (minimal slices, TDD, mutation testing, habit-hooks, budgets, lazy gating, no projected-path edits)

## Risks, Migration & Rollback

- **Risks / Edge Cases:** skill upstream repos may become unavailable; pinned SHAs become stale; sync drift if projected paths are edited directly
- **Migration / Rollback:** skills can be re-synced via `scripts/sync.sh --bump <skill>`; projected-path edits are blocked by pre-commit guard; rollback to previous lock.json SHA restores prior skill state

## Mutation testing (scoped to this design.md target)

- Runner: stryker (see app-repo/stryker.config.json)
- Threshold: 80% mutants killed
- Mutants written: not applicable (control plane has no application code)
- Result: not applicable — mutation testing is scoped to execution-plane design.md targets only

## UI/design pages (lazy ui-ux-pro-max)

- Applies: no — control plane has no rendered UI
- ui-ux-pro-max: not required

## Coaching

- habit-hooks: clean at 2026-12-31
- habit-hooks-review (fresh sub-agent): clean at 2026-12-31

## Approval

- Control plane PR: merged
- Approved by: owner at 2027-01-01

## Links

- apply: openspec/changes/<change-id>/ (pending, execution plane only)
