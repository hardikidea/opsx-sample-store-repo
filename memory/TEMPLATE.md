# memory/ — standard template (read-only, load on demand)

Purpose: lightweight, high-value context only. Load per-agent per-task, never up front.

Format rules (deterministic, low-token):

- One line per item. No sentences where a fragment suffices.
- Checkboxes: `[ ]` pending, `[x]` done, `[~]` blocked.
- No staging, no filler, no "Here's what…", no emoji, no bold decoration.
- Straight quotes only.

Files:

- `active-context.md` — objectives / blockers / progress / pending
- `tasks.md` — `[ ]` / `[x]` / `[~]` task list
- `decisions.md` — choice | rationale | impact (one per line)
- `project-summary.md` — goals / workflows / constraints (bullets only)
- `archive/<change-id>-<date>/` — snapshot after `/opsx-flux-archive`

Lifecycle:

1. Start session: read `active-context.md` + `tasks.md` only.
2. During work: update the matching file immediately.
3. End session: summarize in `active-context.md`; check off in `tasks.md`; drop stale.
4. After `/opsx-flux-archive`: copy `memory/` → `archive/<change-id>-<date>/`; reset working files to this template.
