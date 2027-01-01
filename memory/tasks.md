# Tasks: input validation schema (apply stage)

## Status: TG2 complete (committed); TG3+ blocked on deploy gate 2.7

## Source
- design.md: openspec/changes/input-validation-20270101/design.md (designed)

## 1. Approve spec and design — done (artifacts committed 9683f37)

## 2. Validation layer core (green commit 2.1) — DONE, committed

- [x] 2.1 Red: failing test for validate() middleware at public seam
- [x] 2.2 Green: validate(schema) + zod schemas; 9/9 tests pass; zod declared in package.json + lockfile
- [x] 2.3 habit-hooks clean — snooze.json {} OK; structural scan passed
- [x] 2.4 habit-hooks-review sub-agent clean (after TS2538 fix)
- [x] 2.5 stryker run: 100.00% mutants killed (29/29) >= 80% threshold
- [x] 2.6 Committed feat: add shared zod validation layer
- [ ] 2.7 Deploy gate: human integrates and deploys Task Group 2. Do not start Task Group 3.

## 3. Wire validate() into auth routes — blocked on deploy gate 2.7

## 4. Wire validate() into health routes — blocked

## 5. Archive stage — blocked
