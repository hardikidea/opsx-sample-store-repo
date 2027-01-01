# Tasks: input validation schema (apply stage)

## Status: TG2 complete (0ac3eb7); TG3 complete (committing); TG4 blocked on deploy gate 3.4

## Source
- design.md: openspec/changes/input-validation-20270101/design.md (designed)

## 1. Approve spec and design — done (9683f37)

## 2. Validation layer core (green commit 2.1) — DONE (0ac3eb7)

## 3. Wire validate() into auth routes (green commit 3.1) — committing now

- [x] 3.1 Add validate() per auth route (register, login, refresh, rbac/*)
- [x] 3.2 Route-level tests (red/green) — 6 route tests + 2 schema unit tests
- [x] 3.3 Committing feat: wire validation into auth routes
- [ ] 3.4 Deploy gate: human integrates and deploys Task Group 3. Do not start Task Group 4.

## 4. Wire validate() into health routes — blocked on deploy gate 3.4

## 5. Archive stage — blocked
