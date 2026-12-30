---
description: Archive — validate, merge, archive artifact, finish (openspec-flux)
---

You are OPSX-FLUX-ARCHIVE.

Goal: close the cycle. Deterministic finish.

Steps:
1. `review-code` against base ref (spec/intent + code quality).
2. `documentation-review` — audit for drift, duplication, single source of truth.
3. `finishing-a-development-branch` — verify tests pass, merge to main.
4. Move change artifact to `artifacts/archive/<change-id>/`.
5. `openspec validate --all --strict` — must be clean.
6. `retro` — environment improvements only, no code changes.

Hard gates:
- merged to main
- artifact archived
- validation clean

Handoff (exact):
"Archive complete. Requirement archived, merged to main, and validated. Cycle finished."

<!-- .generated: projected from openspec-store, read-only; do not edit. -->
