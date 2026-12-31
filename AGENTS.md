# AGENTS.md

opsx-sample-store-repo — execution plane. Agent steering grounded in the composio-community/opencode-skills memory-management skill: lightweight memory, high-value context only, incremental updates, deterministic output.

## Memory (read-only, load on demand)

Do not inject memory up front. Load `memory/` files only when an agent (Claude, Codex, OpenCode) needs context for a task.

### How to use while working

**Start of session:** Read `memory/active-context.md` and `memory/tasks.md` to restore context. Never re-explain what's already there.

**During work:** When you make a decision, finish a task, or hit a blocker, update the matching file immediately:

- New decision → `memory/decisions.md`
- Task done / in progress / blocked → `memory/tasks.md`
- Context changed → `memory/active-context.md`

**End of session:** Summarize what changed in `memory/active-context.md` and check off tasks in `memory/tasks.md`. Remove anything stale.

### Archive & reset (after `/opsx-flux-archive`)

When a change is archived:

1. Copy the current `memory/` snapshot to `memory/archive/<change-id>-<date>/`.
2. Reset all `memory/` working files to empty templates (clear objectives, blockers, progress, tasks, decisions).
3. Do not commit archived memory snapshots unless they contain a decision worth keeping.

This keeps memory lightweight for the next change while preserving a record of what was true during this one.

### Files (memory/)

- `active-context.md` — current objectives, blockers, recent progress, pending tasks
- `tasks.md` — task states, updated incrementally
- `decisions.md` — architectural choices, workflow patterns, implementation strategies
- `project-summary.md` — project goals, reusable workflows, recurring preferences

### Rules

1. Keep memory lightweight — simple, structured, easy to review and update.
2. Store high-value context only.
3. Organize structurally — categorized files, no giant unstructured logs.
4. Update incrementally — summarize changes, update task states, remove outdated context; never rewrite everything.
5. Memory must improve execution — reduce repeated explanations, maintain alignment, improve future execution.
6. Review & refine regularly — remove stale context, simplify, merge duplicates.

## Execution plane duties

- .opencode/ — read-only projection from openspec-store (rules, skills).
- openspec/schemas/openspec-flux/ — read-only projection.
- openspec/config.yaml — schema: openspec-flux, skillsScope: project, store_ref pinned SHA.
- opencode-sync-lock.json — store_repo, store_ref (SHA), store_url, artifacts_root.
- scripts/sync.sh — re-project from store_ref; --check drift self-test.
- scripts/promote.sh — copy approved specs/ or rules/ deltas to an openspec-store PR (never artifacts/).
- .githooks/pre-commit — blocks edits to .opencode/ and openspec/schemas/ unless OPENSPEC_SYNC=1; runs habit-hooks.
- .habit-hooks/ — config.toml + snooze.json ({} on main).
- skills/naming-analyzer — code-review naming skill, lazy-loaded and ask-gated
  (projected from openspec-store/skills/naming-analyzer/ to .opencode/skills/,
  .claude/skills/, .codex/skills/). Invoke during code review to analyze
  variable, function, class, and identifier names by severity
  (critical/major/minor).
- opsx-flux commands (in order; each ends with a handoff — type the next explicitly):
  /opsx-flux-explorer → /opsx-flux-propose → /opsx-flux-apply → /opsx-flux-archive.

## Token discipline

- Write like a person, not an assistant. Cut filler, staging, AI-isms. Be direct.
- No staging ("Here's what you need to know"), no chatbot residue ("Great question!", "As an AI…").
- No forced triads; don't start every sentence with "We."
- No inflated significance words ("pivotal", "game changer", "delve into", "landscape").
- Plain headings, no bold decoration, no emoji, straight quotes only.
- Name the actor; no passive voice. Skip "As you know…"

## Deterministic output

- Pin every ref to a full 40-char SHA (opencode-sync-lock.json, openspec/config.yaml). No branches, tags, HEAD.
- Re-project read-only artifacts from openspec-store@store_ref via scripts/sync.sh; CI drift check fails on any diff in .opencode, openspec, opencode-sync-lock.json.
- Never edit projected paths (.opencode/, openspec/). Edit in openspec-store and promote via scripts/promote.sh → PR → merge → re-sync. Blocked by pre-commit guard unless OPENSPEC_SYNC=1.
- snooze.json must be {} on main; snoozes require an approved proposal.md with expiry and owner.

This AGENTS.md complements the workspace-root AGENTS.md writing-style guide; it does not replace it.
