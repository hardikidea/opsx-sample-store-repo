objectives:
- frontend-form-validation-20270102: shared useForm hook + zod schemas, migrate all four forms, remove validate*() models, map server 400 details inline per field. ARCHIVED, cycle complete.

blockers:
- none

progress:
- Change archived cycle complete; commit 6ec381d feat: add shared useForm hook with zod validation for all frontend forms (37 files, working tree clean)
- change moved: openspec/changes/frontend-form-validation-20270102 -> openspec/archive/frontend-form-validation-20270102 (git mv)
- change.json: stage=applied, mutation green (useForm.ts 81.63% >= 80%), coaching clean
- tasks.md: all TG0-TG3 complete
- zod ^4.6.7 added to frontend/package.json + lockfile
- Full frontend vitest: 98 passed, 18/18 files
- tsc clean on new/changed files
- habit-hooks check PASSED (exit 0); snooze.json {}
- habit-hooks-review: CLEAN verdict
- stryker: useForm.ts 81.63% >= 80% (design.md target met)
- review-code (spec/intent + code quality): both sub-agents completed; findings recorded in retro
- openspec validate --all --strict: clean (exit 0, no active items)
- retro recorded in memory/decisions.md (environment improvements only, no code changes)
- NEW: stryker perf — concurrency 4 -> 8 in frontend/stryker.conf.mjs; 3m 1s -> 53s (~3.4x). isolate: false tried first but broke dry-run (jsdom shared-state pollution across test files) and was reverted.
- NEW: stryker perf — added timeoutMS: 2000 (was 5000 default); 53s -> 11s (~5x more, ~16x total vs original). All thresholds still met (useForm.ts 81.63% >= 80%).

pending:
- none (archive cycle complete)

last updated: 2027-01-02
