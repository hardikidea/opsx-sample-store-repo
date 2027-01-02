objectives:
- Implement frontend-form-validation-20270102: shared useForm hook + zod schemas, migrate all four forms (login, roles, permissions, user-management), remove validate*() models, map server 400 details inline per field. COMPLETE.

blockers:
- none

progress:
- Change archived cycle complete; commit 039880b feat: add shared useForm hook with zod validation for all frontend forms (36 files, working tree clean)
- change.json: stage=applied, mutation green (useForm.ts 81.63% >= 80%), coaching clean
- tasks.md: all TG0-TG3 tasks complete
- zod ^4.6.7 added to frontend/package.json + lockfile
- useForm.ts + 4 schemas + useForm.test.ts (9/9)
- All four forms migrated; legacy *.model.ts deleted
- Full frontend vitest: 93 passed, 17/17 files
- tsc clean on new/changed files
- habit-hooks check PASSED (exit 0); snooze.json {}
- habit-hooks-review: CLEAN verdict
- stryker: useForm.ts 81.63% >= 80% (design.md target met)

pending:
- none (ready for /opsx-flux-archive)

last updated: 2027-01-02
