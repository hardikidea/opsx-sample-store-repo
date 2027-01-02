# Tasks: frontend feature-sliced directory structure (frontend-structure-20270102)

## Status: in progress

## Source
- design.md: openspec/changes/frontend-structure-20270102/design.md

## TG1 — shared/ layer (GREEN target)
- [ ] 1.1 Create shared/lib/client.ts + schemas/, shared/hooks/useForm.ts, shared/ui/, shared/utils/clock.ts with index.ts barrels; move tests colocated
- [ ] 1.2 Update all importers of api/, lib/, components/, infrastructure/clock to shared/ paths
- [ ] 1.3 Delete api/, lib/, components/, infrastructure/clock.ts; tsc + vitest green — commit

## TG2 — features/auth/ (GREEN target)
- [ ] 2.1 Create features/auth/ (auth-context.tsx, hooks/useAuth.ts, store/auth-state.ts, services/storage.ts, index.ts barrel) with colocated tests
- [ ] 2.2 Update all importers of auth/ to ../features/auth
- [ ] 2.3 Delete auth/; tsc + vitest green — commit

## TG3 — app/ + pages/ + assets/ (GREEN target)
- [ ] 3.1 Move main.tsx, App.tsx, router.tsx to app/; move unhandled-rejection.* to app/
- [ ] 3.2 Move pages/* into page folders with index.ts barrels; colocate tests
- [ ] 3.3 Move index.css to assets/; update all imports; delete old locations + empty folders
- [ ] 3.4 tsc + vitest green — commit

## TG4 — validation (GREEN target)
- [ ] 4.1 frontend npm test: 98 tests green
- [ ] 4.2 tsc clean; eslint --max-warnings 0 clean
- [ ] 4.3 habit-hooks check (pre-approved placeholder gap if errors out)

## Last applied commit
- none yet

## Mutation gate result
- N/A (pure restructure; no TS runtime logic added or changed)
