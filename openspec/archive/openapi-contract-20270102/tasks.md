# Tasks: OpenAPI contract — backend endpoint documentation

## Status: proposed

## Source
- design.md: openspec/changes/openapi-contract-20270102/design.md

## Merge to main
- All commits on master (main); working tree clean; snooze.json {}

## TG0 — OpenAPI 3.1 YAML spec
- [ ] 0.1 Write failing test: openapi.yaml parses as valid OpenAPI 3.1 (red)
- [ ] 0.2 Write openapi.yaml with all endpoints, auth schemes, structured errors (green)
- [ ] 0.3 Verify spec matches routes.ts and app-error.ts (refactor/review)
- [ ] 0.4 Deploy gate: human integrates and deploys TG0 to dev. Do not start TG1. — awaiting human deploy

## TG1 — Validation gate
- [ ] 1.1 habit-hooks check — NOT WIRED (placeholder config; errors out). Recorded not clean in change.json.
- [ ] 1.2 mutation testing N/A (static YAML, no TS mutants). Recorded N/A in change.json.
- [ ] 1.3 All checks green per scope
- [ ] 1.4 Deploy gate: human integrates and deploys TG1 to prod — awaiting human deploy

## Last applied commit
- none (change not yet applied)

## Mutation gate result
- N/A (static YAML documentation; no TS implementation to mutate)
