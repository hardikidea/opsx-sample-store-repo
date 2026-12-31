# opsx-flux flow — command reference

## Sequence (user confirms between stages)

```
/opsx-flux-explorer → /opsx-flux-propose → /opsx-flux-apply → /opsx-flux-archive
```

No command auto-starts the next. Each ends with an exact handoff line; you type the next command explicitly.

## Stage mapping

| Command  | Schema stage              | Artifact                                         | Gate                                                         |
| -------- | ------------------------- | ------------------------------------------------ | ------------------------------------------------------------ |
| explorer | pre-proposal              | research summary + open questions cleared        | zero open questions                                          |
| propose  | proposal → specs → design | proposal.md ≤150, spec.md, design.md ≤250, tasks | budgets + approvals                                          |
| apply    | apply                     | implementation + tests                           | TDD red/green, habit-hooks clean, review clean, stryker ≥80% |
| archive  | archive                   | archived artifact + merged main                  | `openspec validate --all --strict` clean                     |

## Constraints

- Minimal vertical slices: one capability per change.
- TDD mandatory on apply: red → green → refactor.
- habit-hooks clean before reviewer; fresh habit-hooks-review sub-agent after clean.
- `.habit-hooks/snooze.json` must be `{}` on main.
- No edits inside `.opencode/`, `openspec/schemas/`, or projected paths unless `OPENSPEC_SYNC=1`.
- Rules/skills/schema changes: edit in `openspec-store`, promote via `scripts/promote.sh`, then re-sync.
