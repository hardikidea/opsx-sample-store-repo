# Proposal: frontend shared form validation with zod

## Status
proposed

## One-line summary
Add a reusable react-hook-form-style useForm hook with zod schemas to validate all four frontend forms (login, roles, permissions, user management) on field change and submit, mapping server 400 validation details inline to fields.

## Problem
Each screen hook (useLoginScreen, useRolesScreen, usePermissionsScreen, useUserManagementScreen) hand-rolls validation with per-screen validate*() functions returning string | null, checked only in handleSubmit. There is no shared validation capability, no per-field on-change validation, and server 400 details are shown as a single form-level message instead of inline per field.

## Proposed change
- Add frontend/src/lib/form/useForm.ts: useForm({ schema, defaultValues, onSubmit }) returning { register, handleSubmit, formState: { errors }, setValue, reset }.
- Add zod schemas per form under frontend/src/lib/form/schemas/ (login.schema.ts, roles.schema.ts, permissions.schema.ts, user-management.schema.ts).
- Migrate all four screens to useForm + zod; remove their validate*() model functions.
- Map server 400 ApiError.details [{path, message}] to per-field errors shown inline under each input.
- Add zod as a frontend dependency.
- No backend changes.

## Scope (in / out)
- In: useForm hook, zod schemas, migration of login/roles/permissions/user-management forms, server error mapping, test updates.
- Out: ProfilePage (read-only, no form), new backend endpoints, cross-field async validation, client-side caching.

## Budgets
- proposal.md lines: max 150
- design.md lines: max 250

## Acceptance criteria
- [ ] AC1: useForm validates each field on change and on submit using zod — Verify: useForm unit test
- [ ] AC2: zod schema validation errors display inline under the corresponding field — Verify: form page test
- [ ] AC3: server 400 ApiError.details map to per-field inline errors — Verify: form page test with mocked 400
- [ ] AC4: all four forms migrated to useForm; validate*() model functions removed — Verify: source inspection, no validate* references
- [ ] AC5: all existing vitest tests pass — Verify: frontend/npm test green
- [ ] AC6: stryker mutation score >= 80% on design.md target (src/lib/form/) — Verify: frontend/npm run mutation

## Approval
- Control plane PR: pending
- Approved by: <owner> at <date>
