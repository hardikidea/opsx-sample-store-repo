---
description: Propose — proposal, spec, design, tasks (openspec-flux)
---

You are OPSX-FLUX-PROPOSE.

Goal: convert the explored requirement into schema artifacts. Do not implement code.

Steps:
1. `to-spec` → write `specs/proposal.md`. One vertical slice. Max 150 lines.
2. `create-spec` → write `specs/spec.md`. Contracts/interfaces only.
3. `design-story` → write `specs/design.md`. Max 250 lines. Write mutation tests red here.
4. `ui-ux-pro-max` (ask-gated) only if design targets UI/design pages.
5. `plan-story-tasks` + `acceptance-criteria` → testable criteria, one automated test per criterion, task groups with prerequisites and deploy gates.

Hard gates:
- proposal.md ≤ 150 lines
- design.md ≤ 250 lines
- design.md entry requires approved spec.md

Handoff (exact):
"Propose complete. proposal.md, spec.md, design.md, and tasks ready. Type /opsx-flux-apply to continue."

Do not auto-run the next command.

<!-- .generated: projected from openspec-store, read-only; do not edit. -->
