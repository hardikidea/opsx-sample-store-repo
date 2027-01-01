# openspec-store / rules/core.md

Control Plane governance rules. These rules apply to every change flowing
through the openspec-flux schema (proposal -> specs -> design -> apply) and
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

Test-first is mandatory on every `apply` stage. No exceptions.

- Red: write a failing test for the behavior before any implementation code.
- Green: write the minimal implementation to make the test pass.
- Refactor: only after tests pass, keep the same green bar.
- No production code without a failing test first.
- Each task is its own green commit; never split red and green into separate commits.
- A change is not complete until its tests are green and the mutation-testing
  gate (section 3) passes for `design.md` targets.

Tests live at seams (public interfaces), never against internals. See the
synced `mattpocock` TDD skill (`skills/mattpocock/tdd/SKILL.md`) and mandatory nullables skill (`skills/import/nullables/SKILL.md`).

## 3. Mutation testing — `design.md` targets only

Scoped mutation testing applies exclusively to `design.md` targets:

- Mutation testing (via the project's mutation runner, e.g. `stryker`) runs on
  the implementation covered by a `design.md`.
- It is forbidden to run or gate mutation testing on `proposal.md`, `spec.md`,
  or non-design artifacts.
- A `design.md` is only "applied" when its mutants are killed at the
  configured threshold and the habit-hooks coach reports clean.
- Record the mutation score and threshold gate in the change record/memory
  before committing (e.g. `src/auth/` = 80.24% ≥ 80%).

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

Skills are loaded lazily, never up front. All skills are ask-gated by default
and none are loaded up front.

- Only gate the skills a stage actually needs (see `openspec/config.yaml`
  `skillsScope: project` and `opencode.jsonc` skill gates).
- Skills are optional; a stage may run with zero skills loaded.
- When a skill is loaded, it is lazy-loaded and `ask`-gated — never loaded up front.
- `ui-ux-pro-max`, `frontend-design`, `wireframing`, `user-flow-mapping`,
  `accessibility-testing`, `logo-design`, `architecture`, `domain-slices`,
  `react-testing`, `agent-coding-standards` are all ask-gated.
- Coaching/review: `habit-hooks` then a fresh `habit-hooks-review` sub-agent in
  `apply`.
- Cross-cutting review skills (`scott-cc/*`, `superpowers/*`) are `ask`-gated.

## 8. Mandatory nullables skill

The nullables skill (`skills/import/nullables/SKILL.md`) is mandated for every
`apply` stage that writes implementation code touching external I/O (HTTP,
files, databases, clocks, random numbers, secrets). It is not optional for
`design.md` targets.

- Tests for new I/O-bound code must use Nullables (`create()`/`createNull()`)
  with embedded stubs living in production code — never mock libraries, never
  `vi.mock`, never stubs defined in test files.
- Every infrastructure wrapper exposed to tests must provide `create()` and
  `createNull()` factory methods, introduced test-first.
- Assert state/output, not interaction; keep tests narrow, sociable,
  state-based.
- Any new production code in an `apply` stage that touches external I/O must
  be refactored to Nullables before the habit-hooks and mutation gates pass.

## 9. No edits inside projected paths

- `.opencode/`, `openspec/`, and any other projection copied from
  `openspec-store` are read-only in `app-repo`.
- All edits to rules, skills, or schemas happen in `openspec-store` and are
  promoted via `scripts/promote.sh` → PR → merge → re-sync.
- Direct edits inside projected paths in `app-repo` are blocked by the
  pre-commit guard unless `OPENSPEC_SYNC=1` is set.

## 10. Enforcement

- CI: `.github/workflows/drift-check.yml` runs `scripts/sync.sh --check` and
  fails on diff in `.opencode`, `openspec`, or `opencode-sync-lock.json`.
- Pre-commit: `.githooks/pre-commit` blocks edits to projected paths and runs
  `habit-hooks` if installed.
- No `artifacts/` directory may exist in `openspec-store` (control plane is
  artifact-free).

## 11. One question at a time

During explore and clarification, ask one question at a time. Do not batch
multiple questions in a single turn. Wait for the user's answer before asking
the next.

## 12. Controller error status codes

Controllers must map expected domain/business errors to the appropriate 4xx
status code (e.g. 409 for re-enrollment or not-enrolled, 401 for invalid
credentials/token). Return 500 only for unexpected/internal failures. Never
let an expected service/repository error surface as a 500.

## 13. Task groups & commit discipline

Every change is broken into task groups, each its own green commit:

- Each task group contains related functionality that can be independently
  deployed and reviewed. A task group need not be releasable.
- Each task is its own green commit. Never split red and green into separate
  tasks/commits.
- When a task group must be live in production before the next one is built,
  end it with a deploy gate task: `- [ ] N.M Deploy gate: a human integrates
  and deploys Task Group N. Do not start Task Group N+1.`
- The plan ends with a validation task group: either a manual check by a human
  or something the agent can run.

## 14. Change artifact placement

Every requirement is a fresh change with its own change-id. Its artifacts
(proposal.md, spec.md, design.md, tasks.md, change.json) live under
`artifacts/changes/<change-id>/` in the execution plane (`app-repo`).

- Never write per-change artifacts to `specs/` in `app-repo`. The `specs/`
  directory is not the apply-stage location for per-change artifacts.
- Each change-id gets a fresh directory; do not reuse or overwrite another
  change's directory.
- When a change is archived, move the whole `<change-id>/` directory from
  `artifacts/changes/` to `artifacts/archive/<change-id>/`.
- `artifacts/` is NEVER synced to or from `openspec-store` (control plane is
  artifact-free).
<!-- .generated: projected from openspec-store, read-only; do not edit. -->
