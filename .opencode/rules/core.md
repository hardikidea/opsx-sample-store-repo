# openspec-store / rules/core.md

Control Plane governance rules. These rules apply to every change flowing
through the mattpocock-flow schema (proposal -> specs -> design -> apply) and
to both the control plane (`openspec-store`) and the execution plane
(`app-repo` projections).

## 1. Minimal vertical slices

Every change must be a minimal vertical slice: one end-to-end behavior,
touching the fewest files, one schema stage at a time.

- Propose one capability per `proposal.md`.
- One `spec.md` per contract/interface; one `design.md` per implementation
  boundary.
- No "while you're at it" bundling. Unrelated refactors, cleanups, or
  speculative additions are rejected in review.

## 2. TDD (Test-Driven Development)

Test-first is mandatory on every `apply` stage:

- Red: write a failing test for the behavior before any implementation code.
- Green: write the minimal implementation to make the test pass.
- Refactor: only after tests pass, keep the same green bar.
- A change is not complete until its tests are green and the mutation-testing
  gate (section 4) passes for `design.md` targets.

Tests live at seams (public interfaces), never against internals. See the
synced `mattpocock` TDD skill (`skills/mattpocock/tdd/SKILL.md`).

## 3. Mutation testing — `design.md` targets only

Scoped mutation testing applies exclusively to `design.md` targets:

- Mutation testing (via the project's mutation runner, e.g. `stryker`) runs on
  the implementation covered by a `design.md`.
- It is forbidden to run or gate mutation testing on `proposal.md`, `spec.md`,
  or non-design artifacts.
- A `design.md` is only "applied" when its mutants are killed at the
  configured threshold and the habit-hooks coach reports clean.

## 4. habit-hooks coaching priority

habit-hooks is the primary structural coach and runs before any reviewer:

- `habit-hooks` must report clean on every change before a human/LLM reviewer
  is engaged.
- After `habit-hooks` is clean, a fresh `habit-hooks-review` sub-agent is
  spawned in the `apply` stage to catch what structural linting cannot
  (correctness, design, edge cases).
- habit-hooks ratchet settings in `.habit-hooks/config.toml` are enforced in CI
  and never lowered without an approved `proposal.md` in `openspec-store`.

## 5. No unapproved snoozes

- `.habit-hooks/snooze.json` must be `{}` (empty) on `main` of both repos.
- A snooze entry requires an approved `proposal.md` (control plane) with an
  expiry date and an owner.
- Unapproved or expired snoozes fail CI drift & snooze audit (see
  `.github/workflows/drift-check.yml`).
- Snoozes are never committed through the pre-commit guard unless
  `OPENSPEC_SYNC=1` is set by an authorized sync run.

## 6. Strict budgets

| Artifact   | Max lines | Stage        |
|------------|-----------|--------------|
| `proposal.md` | 150       | proposal     |
| `design.md`   | 250       | design       |

- Budgets are enforced by CI and by the pre-commit guard.
- Exceeding a budget requires a justified amendment `proposal.md`, not an inline
  exception.

## 7. Lazy skill gating

Skills are loaded lazily, never up front:

- Only gate the skills a stage actually needs (see `openspec/config.yaml`
  `skillsScope: project` and `opencode.jsonc` skill gates).
- UI/design pages: `ui-ux-pro-max` is lazy-loaded only when a `design.md`
  targets UI/design pages.
- Coaching/review: `habit-hooks` then a fresh `habit-hooks-review` sub-agent in
  `apply`.
- Cross-cutting review skills (`scott-cc/*`, `superpowers/*`) are `ask`-gated.

## 8. No edits inside projected paths

- `.opencode/`, `openspec/`, and any other projection copied from
  `openspec-store` are read-only in `app-repo`.
- All edits to rules, skills, or schemas happen in `openspec-store` and are
  promoted via `scripts/promote.sh` → PR → merge → re-sync.
- Direct edits inside projected paths in `app-repo` are blocked by the
  pre-commit guard unless `OPENSPEC_SYNC=1` is set.

## 9. Enforcement

- CI: `.github/workflows/drift-check.yml` runs `scripts/sync.sh --check` and
  fails on diff in `.opencode`, `openspec`, or `opencode-sync.lock.json`.
- Pre-commit: `.githooks/pre-commit` blocks edits to projected paths and runs
  `habit-hooks` if installed.
- No `artifacts/` directory may exist in `openspec-store` (control plane is
  artifact-free).

<!-- .generated: projected from openspec-store, read-only; do not edit. Edit in openspec-store and promote via scripts/promote.sh -->
