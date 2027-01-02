objectives:
- frontend-form-validation-20270102: shared useForm hook + zod schemas, migrate all four forms, remove validate*() models, map server 400 details inline per field. ARCHIVED, cycle complete.
- frontend-structure-20270102: restructure frontend/src to feature-sliced layout (app/, pages/, features/auth, shared/{ui,hooks,lib,utils}, assets/) with barrel index.ts exports and unidirectional imports per react-directory-structure skill. CYCLE COMPLETE — apply commits 6438a46 / ff3e7d9 / 9d669ed; archive commit 6b98f68; retro dffe0dd; artifact moved to openspec/archive/frontend-structure-20270102/; openspec validate clean.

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
- frontend-structure-20270102 archive cycle complete: artifact git mv'd to openspec/archive/frontend-structure-20270102/ (commit 6b98f68), retro committed (dffe0dd), openspec validate --all --strict clean (exit 0); working tree clean on master
- NEW: stryker perf — concurrency 4 -> 8 in frontend/stryker.conf.mjs (committed 45e34d9); warm-cache runs ~seconds, fresh runs ~2m3s (was 3m1s). isolate: false tried first but broke dry-run (jsdom shared-state pollution) and was reverted.
- NEW: stryker perf — timeoutMS: 2000 tested and reverted (no benefit on fresh runs).
- NEW: stryker perf — option 4 excludes tested (!src/lib/form/schemas/**, !src/pages/*Page.tsx) and reverted: fresh runs still ~2m3s and show useForm.ts at 77.55% (< 80% gate). Excludes don't meaningfully speed up fresh runs.
- ISSUE: fresh stryker runs (deleted incremental cache) show useForm.ts at 77.55%, below the 80% design.md gate. Warm-cache runs show 81.63%. DIAGNOSED: this is pre-existing, NOT caused by concurrency=8 — concurrency=4 fresh run also gives 77.55%. Concurrency=8 confirmed faster (2m3s fresh vs 2m55s at concurrency=4) with identical score. Root cause of warm-vs-fresh score gap is incremental-cache-related / mutant nondeterminism, needs separate investigation.

pending:
- redis-integration-20270102 apply — BLOCKED at stryker gate (TG3.4)

last updated: 2027-01-02
