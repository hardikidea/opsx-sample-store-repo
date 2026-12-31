# Design: <Change Name>

## Status
designed

## Source
- spec.md: specs/spec.md (approved)

## Implementation boundary
<Single implementation boundary this design covers.>

## Technical Approach

<Summarize the implementation strategy, chosen libraries/patterns, and how the change integrates with existing modules.>

## Architecture Decisions

### Decision: <Chosen Option> over <Alternative>

<Explain why this approach was chosen:>
- <Primary benefit or constraint satisfied>
- <Trade-off accepted and why it is acceptable>
- <Compatibility or performance consideration>

## Data Flow & Interfaces

<!-- Replace with a concise flow diagram, state transitions, or key type/API signatures. -->

```text
<Caller / Trigger>
       │
       ▼
<Component / Handler> ──► <State / Storage / External Service>
       │
       ▼
<Observable Response>
```

- **Key Interfaces / Contracts:** `<Module or type name>` — <brief signature or responsibility>

## File Changes

- `<path/to/new_file>` (new) — <purpose of this file>
- `<path/to/existing_file>` (modified) — <what changes and why>
- `<path/to/deprecated_file>` (removed, if applicable) — <reason for removal>

## Risks, Migration & Rollback

- **Risks / Edge Cases:** <concurrency, failure modes, rate limits, or backward-compatibility impact>
- **Migration / Rollback:** <schema/config migration steps or how to safely revert without data loss>

## Mutation testing (scoped to this design.md target)
- Runner: stryker (see app-repo/stryker.config.json)
- Threshold: 80% mutants killed
- Mutants written: <path to mutation tests>
- Result: <pass/fail> at <date>

## UI/design pages (lazy ui-ux-pro-max)
- Applies: <yes/no>
- If yes: ui-ux-pro-max loaded lazily; pages affected: <list>

## Coaching
- habit-hooks: clean at <date>
- habit-hooks-review (fresh sub-agent): clean at <date>

## Links
- apply: artifacts/changes/<change-id>/ (pending)

<!-- .generated: projected from openspec-store, read-only; do not edit. -->
