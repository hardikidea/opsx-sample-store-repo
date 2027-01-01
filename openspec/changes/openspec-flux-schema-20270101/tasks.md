# Tasks: openspec-flux schema v1

## Status

planned

## Source

- spec.md: openspec/changes/openspec-flux-schema-20270101/spec.md (approved)
- design.md: openspec/changes/openspec-flux-schema-20270101/design.md (approved)

Generated after `specs` and `design`. Tracked during `/opsx-flux-apply`; check off items with `- [x]` as they complete.
Keep tasks small enough to finish in one session, grouped by milestone with hierarchical numbering (1.1, 1.2, ...).
Include tests and documentation inside the milestone group that introduces the behavior — not in a separate catch-up phase.
Every task MUST state how it is verified (test, CLI command, or observable check).

## 1. Approve schema artifacts

- [ ] 1.1 Approve `openspec/changes/openspec-flux-schema-20270101/proposal.md` (status: proposed -> approved) — Verify: status field reads "approved"
- [ ] 1.2 Approve `openspec/changes/openspec-flux-schema-20270101/spec.md` (status: specified -> approved) — Verify: status field reads "approved"
- [ ] 1.3 Approve `openspec/changes/openspec-flux-schema-20270101/design.md` (status: designed -> approved) — Verify: status field reads "approved"

## 2. Verify design stage exit guards

- [ ] 2.1 Confirm design.md under 250 lines budget — Verify: line count <= 250
- [ ] 2.2 Confirm tasks.md planned with milestones and verification steps — Verify: this file exists and is checked
- [ ] 2.3 Confirm mutation tests scoped to design.md targets only — Verify: stryker config targets design.md implementation only

## 3. Apply stage (TDD red/green/refactor)

- [ ] 3.1 Write failing test at the public seam (red) — Verify: test fails before implementation
- [ ] 3.2 Minimal implementation to make test pass (green) — Verify: test passes
- [ ] 3.3 Refactor on green bar, behavior unchanged — Verify: test still passes after refactor
- [ ] 3.4 `bin/habit-hooks check` clean — Verify: habit-hooks reports no structural smells
- [ ] 3.5 Fresh `habit-hooks-review` sub-agent — Verify: correctness, design, edge cases clean
- [ ] 3.6 `stryker run` scoped to changed implementation files, threshold >= 80%, concurrency 8 — Verify: mutant kill rate >= 80% (run once before commit, not during TDD red/green)
- [ ] 3.7 Commit with semantic-commits prefix — Verify: `git log` shows `feat: <summary>`

## 4. Archive stage

- [ ] 4.1 `review-code` against base ref — Verify: spec/intent and code quality axes pass
- [ ] 4.2 `documentation-review` — Verify: no drift, no duplication, single source of truth
- [ ] 4.3 Move change artifact to `artifacts/archive/<change-id>/` — Verify: artifact exists in archive
- [ ] 4.4 `openspec validate --all --strict` clean — Verify: validation passes
- [ ] 4.5 `retro` — environment improvements only, no code changes

## 5. Scaffolding complete (already done)

- [x] 5.1 Approve openspec-flux schema artifacts (proposal, spec, design) and add tasks.md — Verify: git commit debf972 on master
