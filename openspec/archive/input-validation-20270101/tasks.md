# Tasks: input validation schema

## Status
planned

## Source
- spec.md: openspec/changes/input-validation-20270101/spec.md (specified)
- design.md: openspec/changes/input-validation-20270101/design.md (designed)

## 1. Approve spec and design (prerequisite for apply)

- [ ] 1.1 Approve spec.md — Verify: status field reads "approved"
- [ ] 1.2 Approve design.md (under 250 lines budget) — Verify: line count <= 250

## 2. Validation layer core (green commit 2.1)

- [ ] 2.1 Write failing test for validate() middleware at public seam (red) — Verify: vitest fails before implementation
- [ ] 2.2 Implement validate(schema) + zod schemas (green) — Verify: test passes, zod declared in backend/package.json
- [ ] 2.3 habit-hooks clean — Verify: habit-hooks reports no structural smells
- [ ] 2.4 Fresh habit-hooks-review sub-agent — Verify: correctness, design, edge cases clean
- [ ] 2.5 stryker run scoped to backend/src/validation/**, threshold >= 80% — Verify: mutant kill rate >= 80%
- [ ] 2.6 Commit feat: add shared zod validation layer — Verify: git log shows feat: prefix
- [ ] 2.7 Deploy gate: a human integrates and deploys Task Group 2. Do not start Task Group 3. — Verify: validation layer deployed

## 3. Wire validate() into auth routes (green commit 3.1)

- [ ] 3.1 Add validate() per auth route (register, login, refresh, rbac/*) — Verify: invalid body/query/params -> 400
- [ ] 3.2 Route-level tests (red/green) — Verify: vitest passes for each route group
- [ ] 3.3 Commit feat: wire validation into auth routes — Verify: git log shows feat: prefix
- [ ] 3.4 Deploy gate: a human integrates and deploys Task Group 3. Do not start Task Group 4. — Verify: auth route validation deployed

## 4. Wire validate() into health routes (green commit 4.1)

- [ ] 4.1 Add validate() to health routes where meaningful — Verify: health GET routes unaffected
- [ ] 4.2 health tests pass — Verify: vitest passes for health
- [ ] 4.3 Commit feat: wire validation into health routes — Verify: git log shows feat: prefix
- [ ] 4.4 Deploy gate: a human integrates and deploys Task Group 4. Do not start Task Group 5. — Verify: health route validation deployed

## 5. Archive stage

- [ ] 5.1 review-code against base ref — Verify: spec/intent and code quality axes pass
- [ ] 5.2 documentation-review — Verify: no drift, no duplication
- [ ] 5.3 Move change artifact to openspec/archive/input-validation-20270101/ — Verify: artifact exists in archive
- [ ] 5.4 openspec validate --all --strict clean — Verify: validation passes
- [ ] 5.5 retro — environment improvements only, no code changes
