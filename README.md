# 🏗️ opsx-sample-store-repo — Execution Plane

Application code, artifacts, and OpenCode/Habit Hooks configuration for the
hub-and-spoke OpenSpec workspace. This repo projects `rules/`, `skills/`, and
`schemas/openspec-flux/` from `openspec-store` (control plane) as read-only.

---

## 📊 Stats

| Metric                   | Value |
| ------------------------ | ----- |
| 🧩 Lazy skills           | 2     |
| ✅ Math tests            | 11    |
| 🪝 Hooks stages          | 3     |
| ⚡ opsx-flux commands    | 4     |
| 📦 Read-only projections | 3     |

![Lazy skills](https://img.shields.io/badge/skills-2-blue)
![Tests](https://img.shields.io/badge/tests-11-green)
![Commands](https://img.shields.io/badge/commands-4-blue)
![Projections](https://img.shields.io/badge/projections-3-green)

---

## 📂 Layout

```
opsx-sample-store-repo/
├── src/                          # application code (TDD; math.ts + math.test.ts)
├── artifacts/                    # changes/, contracts/, evaluations/ (NEVER synced to store)
├── .habit-hooks/                 # habit-hooks coaching config
├── .opencode/                    # read-only projection from openspec-store
├── openspec/schemas/openspec-flux/   # read-only projection from openspec-store
├── scripts/                      # sync.sh, promote.sh
├── .githooks/pre-commit          # blocks projected-path edits; runs habit-hooks
├── .github/workflows/drift-check.yml # CI drift & snooze audit
├── opencode.jsonc                # OpenCode config (permission, skills gates, bash defaults)
├── openspec-sync.lock.json       # store_repo, store_ref, artifacts_root (pinned SHA)
├── openspec/config.yaml          # schema, skillsScope, context, rules, apply guidance
├── stryker.config.json           # mutation testing (design.md targets only)
├── package.json                  # Node stack
├── openspec-workflow.mmd         # Mermaid flowchart of openspec-flux schema stages
└── SETUP.md                      # step-by-step setup and usage
```

---

## 🚀 Getting started

See [`SETUP.md`](SETUP.md) for prerequisites, clone, pre-commit guard,
re-projection, dependency install, test, and verification steps.

---

## 📈 openspec-flux Workflow Diagram

The file `openspec-workflow.mmd` is a Mermaid flowchart that visualizes the
openspec-flux schema stages (proposal → specs → design → apply → archive).
Render it with any Mermaid-compatible viewer or the Mermaid CLI.

---

## 🧩 Skills (lazy, ask-gated — projected from openspec-store)

Skills live under `.opencode/skills/`, `.claude/skills/`, `.codex/skills/` as
read-only symlinks to `openspec-store/skills/`. They are lazy-loaded and
ask-gated — never loaded up front.

| Skill             | Purpose                                                                                              |
| ----------------- | ---------------------------------------------------------------------------------------------------- |
| `session-handoff` | Create/resume handoff documents so fresh agents continue work with zero ambiguity.                   |
| `naming-analyzer` | Analyze variable/function/class names by severity (critical/major/minor). Invoke during code review. |

Usage: `@session-handoff` or `@naming-analyzer`.

---

## 🪝 Hooks

`.githooks/pre-commit`:

- Blocks edits to `.opencode/` and `openspec/schemas/` unless `OPENSPEC_SYNC=1`.
- Runs prettier, eslint, and habit-hooks on commit.

Install: `ln -s ../../.githooks/pre-commit .git/hooks/pre-commit`

---

## 🔄 Promotion PR flow (execution plane → control plane)

All rules/skills/schemas changes originate in `openspec-store`. To flow an
approved `specs/` or `rules/` delta back:

```bash
./scripts/promote.sh --from specs/spec.md --change-id <change-id>
```

This copies only `specs/` or `rules/` (NEVER `artifacts/`) to a
`promote/<change-id>` branch in `openspec-store`. Open a PR, merge, then
re-sync: `OPENSPEC_SYNC=1 ./scripts/sync.sh --check`

---

## ⚙️ OpenSpec config

`openspec/config.yaml` pins `schema: openspec-flux`, `skillsScope: project`,
and the store ref. Mutation testing (stryker) is scoped to `design.md` targets
only (`stryker.config.json`, threshold 80%).

---

## ✅ Verification

CI (`.github/workflows/drift-check.yml`) re-projects from `store_ref`, fails on
diff in `.opencode`, `openspec/`, or `opencode-sync-lock.json`, and flags any
diff in `.habit-hooks/snooze.json` for manual review.

---

## 🔌 MCP

`opencode.jsonc` wires the open-source
`@modelcontextprotocol/server-filesystem` (no API key) by default. Install once
with `npm install -g @modelcontextprotocol/server-filesystem`. The Context7
block remains commented out — enable only if you have a `CONTEXT7_API_KEY`.

The `openspec` CLI (`bin/openspec`) and `habit-hooks` CLI (`bin/habit-hooks`)
are provided locally under `bin/`.

---
