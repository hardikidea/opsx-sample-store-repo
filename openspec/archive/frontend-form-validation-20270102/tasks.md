# Tasks: frontend shared form validation with zod

## Status
applied — cycle complete

## Source
- spec.md: openspec/changes/frontend-form-validation-20270102/spec.md
- design.md: openspec/changes/frontend-form-validation-20270102/design.md

## Acceptance criteria (one automated test per criterion)
- AC1: useForm validates each field on change and on submit using zod — Test: frontend/src/lib/form/useForm.test.ts (red first)
- AC2: zod schema validation errors display inline under the corresponding field — Test: LoginPage.test.tsx / RolesPage.test.tsx / PermissionsPage.test.tsx / UserManagementPage.test.tsx
- AC3: server 400 ApiError.details map to per-field inline errors — Test: page test with mocked ApiError 400 details
- AC4: all four forms migrated to useForm; validate*() model functions removed — Test: source inspection / grep for validate* references
- AC5: all existing vitest tests pass — Test: frontend/npm test
- AC6: stryker mutation score >= 80% on design.md target — Test: frontend/npm run mutation

## TG0 — useForm hook + zod schemas (deploy gate 0)
- [x] 0.1 Write failing test: useForm validates fields on change/submit — frontend/src/lib/form/useForm.test.ts red — Verify: vitest run on useForm.test.ts fails
- [x] 0.2 Implement useForm hook — useForm.ts green — Verify: useForm.test.ts passes
- [x] 0.3 Add zod schemas for all four forms — schemas/*.schema.ts — Verify: schemas parse valid/invalid input
- [x] 0.4 Add zod dependency to frontend/package.json — Verify: npm install clean
- [x] 0.5 Deploy gate: human integrates and deploys TG0 to dev. Do not start TG1.

## TG1 — Migrate login form to useForm (deploy gate 1)
- [x] 1.1 Write failing test: LoginPage validates email/password inline via useForm — LoginPage.test.tsx red — Verify: vitest run on LoginPage.test.tsx fails
- [x] 1.2 Migrate useLoginScreen to useForm + login.schema; remove validateLoginCredentials — LoginPage.test.tsx green — Verify: vitest run on LoginPage.test.tsx passes
- [x] 1.3 Deploy gate: human integrates and deploys TG1 to dev. Do not start TG2.

## TG2 — Migrate roles, permissions, user-management forms to useForm (deploy gate 2)
- [x] 2.1 Write failing tests: RolesPage/PermissionsPage/UserManagementPage validate inline via useForm — page tests red — Verify: vitest run on page tests fails
- [x] 2.2 Migrate useRolesScreen/usePermissionsScreen/useUserManagementScreen to useForm; remove validateRole/validatePermission/validateAssignment/validateGrant — page tests green — Verify: vitest run on page tests passes
- [x] 2.3 Delete *.model.ts files for migrated forms — Verify: no validate* references remain
- [x] 2.4 Deploy gate: human integrates and deploys TG2 to dev. Do not start TG3.

## TG3 — Validation gate (deploy gate 3)
- [x] 3.1 habit-hooks clean on frontend/src/ — Verify: habit-hooks check passes
- [x] 3.2 stryker mutation score >= 80% on design.md targets (src/lib/form/useForm.ts) — Verify: frontend/npm run mutation — 81.63% >= 80%
- [x] 3.3 All vitest tests green — Verify: frontend/npm test — 93/93 across 17 files
- [x] 3.4 Deploy gate: human integrates and deploys TG3 to prod

## Merge to main
- All TG commits pushed to origin/master (main); habit-hooks clean; snooze.json {}
