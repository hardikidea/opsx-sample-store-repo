# opsx-sample-store-repo — Execution Plane

Application code, artifacts, and OpenCode/Habit Hooks configuration for the
hub-and-spoke OpenSpec workspace. This repo projects `rules/`, `skills/`, and
`schemas/openspec-flux/` from `openspec-store` (control plane) as read-only.

```
opsx-sample-store-repo/
├── src/                          # application code (TDD; math.js + math.test.js)
├── artifacts/                    # changes/, contracts/, evaluations/ (NEVER synced to store)
│   └── changes/_meta.template.json
├── .habit-hooks/                 # habit-hooks coaching config
│   ├── config.toml               # sensor/linter/duplication wiring + ratchet settings
│   └── snooze.json               # {} on main (no unapproved snoozes)
├── .opencode/                    # read-only projection from openspec-store
│   ├── rules/                    # (projected from openspec-store/rules)
│   └── skills/                   # (projected from openspec-store/skills)
├── openspec/schemas/openspec-flux/   # read-only projection from openspec-store
├── scripts/
│   ├── sync.sh                   # re-project from store_ref; --check drift self-test
│   └── promote.sh                # copy approved specs/ or rules/ deltas -> openspec-store PR
├── .githooks/pre-commit          # blocks projected-path edits; runs habit-hooks
├── .github/workflows/drift-check.yml # CI drift & snooze audit
├── opencode.jsonc                # OpenCode config (permission, skills gates, bash defaults)
├── opencode-sync.lock.json       # store_repo, store_ref, artifacts_root (pinned SHA)
├── openspec/config.yaml          # schema, skillsScope, context, rules, apply guidance
├── stryker.config.json           # mutation testing (design.md targets only)
├── package.json                  # Node stack
├── openspec-workflow.mmd         # Mermaid flowchart of openspec-flux schema stages
└── README.md
```

## openspec-flux Workflow Diagram

The file `openspec-workflow.mmd` is a Mermaid flowchart that visualizes the openspec-flux schema stages (proposal → specs → design → apply → archive). Render it with any Mermaid-compatible viewer or the Mermaid CLI.

## Setup

```bash
# 1. Clone both repos side by side (openspec-store is the control plane).
git clone <openspec-store-url> ../openspec-store
git clone <opsx-sample-store-repo-url> opsx-sample-store-repo
cd opsx-sample-store-repo

# 2. Install the pre-commit guard.
ln -s ../../.githooks/pre-commit .git/hooks/pre-commit
chmod +x .git/hooks/pre-commit

# 3. Re-project read-only OpenSpec artifacts from openspec-store at store_ref.
OPENSPEC_SYNC=1 ./scripts/sync.sh --check \
  --store-ref <STORE_SHA> \
  --store-repo <openspec-store-url>

# 4. Install deps and run tests (TDD).
npm install
npm test

# 5. Verify OpenSpec CLI (provided locally under bin/; no external install required).
bin/openspec --version
bin/openspec schema validate openspec/schemas/openspec-flux/schema.yaml
# (sync.sh also validates SKILL.md fixtures with python3 + jq.)
```

## Habit Hooks (coaching)

Run the structural coach (provided locally under `bin/`; no external install required):

```bash
bin/habit-hooks check --config .habit-hooks/config.toml

# After habit-hooks is clean, spawn a fresh habit-hooks-review sub-agent
# in the apply stage (per openspec-store rules/core.md).
```

Ratchet settings live in `.habit-hooks/config.toml`. They are never lowered
without an approved `proposal.md` in `openspec-store`.

`.habit-hooks/snooze.json` must be `{}` on `main`. Any snooze requires an
approved `proposal.md` with an expiry and owner; unapproved/expired snoozes
fail CI drift & snooze audit.

## opsx-flux slash commands (projected from openspec-store)

Run in order; each command ends with a handoff — type the next explicitly.

```bash
/opsx-flux-explorer   # research + grill, zero open questions
/opsx-flux-propose    # proposal.md, spec.md, design.md, tasks
/opsx-flux-apply      # TDD → habit-hooks → habit-hooks-review → stryker ≥80% → commit
/opsx-flux-archive    # review → docs → merge → archive → openspec validate --all --strict
```

See `.opencode/commands/opsx-flux-flow.md` for full reference.

## Skills (lazy, ask-gated — projected from openspec-store)

Skills live under `.opencode/skills/`, `.claude/skills/`, `.codex/skills/` as
read-only symlinks to `openspec-store/skills/`. They are lazy-loaded and
ask-gated — never loaded up front.

| Skill             | Purpose                                                                                                                                                                                                          |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `session-handoff` | Create/resume handoff documents so fresh agents continue work with zero ambiguity (agent context exhaustion). Trigger: session ending, context full, milestone complete, or user says "create handoff"/"resume". |
| `naming-analyzer` | Analyze variable/function/class names and suggest better names by severity (critical/major/minor). Invoke during code review.                                                                                    |

Usage: `@session-handoff` or `@naming-analyzer`. Skill quality follows
`@.opencode/skills/scott-cc/writing-skills-excellence/SKILL.md` (name matches
directory, description starts with "Use when...", < 500 lines, frontmatter
valid, SKILL.md ALL CAPS).

## Hooks

`.githooks/pre-commit`:

- Blocks edits to `.opencode/` and `openspec/schemas/` unless `OPENSPEC_SYNC=1`
  (authorized sync run only). Edit in `openspec-store` and promote instead.
- Runs `habit-hooks check` if the CLI is installed.

Install: `ln -s ../../.githooks/pre-commit .git/hooks/pre-commit`

## Promotion PR flow (opsx-sample-store-repo -> openspec-store)

All rules/skills/schemas changes originate in `openspec-store`. If an approved
`specs/` or `rules/` delta needs to flow back into the control plane:

```bash
./scripts/promote.sh --from specs/spec.md --change-id <change-id> \
  --message "promote <change-id>"
```

This copies only `specs/` or `rules/` (NEVER `artifacts/`) to a
`promote/<change-id>` branch in `openspec-store`. Then open a PR from that
branch into `openspec-store` main. After merge, re-sync:

```bash
OPENSPEC_SYNC=1 ./scripts/sync.sh --check
```

## OpenSpec config

`openspec/config.yaml` pins `schema: openspec-flux`, `skillsScope: project`,
and the store ref. Mutation testing (stryker) is scoped to `design.md` targets
only (`stryker.config.json`, threshold 80%).

## Verification

CI (`.github/workflows/drift-check.yml`):

- checks out `app-repo` and `openspec-store` (`STORE_REPO_URL`, optional
  `STORE_DEPLOY_KEY` / `GITHUB_TOKEN`),
- verifies `openspec` CLI availability,
- runs `scripts/sync.sh --check`,
- fails on diff in `.opencode`, `openspec`, or `opencode-sync.lock.json`,
- flags any diff in `.habit-hooks/snooze.json` for manual review.

## Manual verification items

- `STORE_REPO_URL`, `STORE_DEPLOY_KEY`, and `GITHUB_TOKEN` for CI checkout of
  `openspec-store` (private repo).
- Stryker (`npm install` + `npm run mutation`) requires network/install of the
  mutation runner; `stryker.config.json` is present but not executed here.

MCP: `opencode.jsonc` now wires the open-source
`@modelcontextprotocol/server-filesystem` (no API key) by default. Install once
with `npm install -g @modelcontextprotocol/server-filesystem`. The commercial
Context7 block remains commented out — only enable it if you have a
`CONTEXT7_API_KEY`.

The `openspec` CLI (`bin/openspec`) and `habit-hooks` CLI (`bin/habit-hooks`)
are provided locally under `bin/` and no longer require a separate install.
