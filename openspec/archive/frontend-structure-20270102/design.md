# Design: frontend feature-sliced directory structure

## Status
designed

## Source
- spec.md: openspec/changes/frontend-structure-20270102/spec.md

## Implementation map (old path -> new path)
src/main.tsx -> src/app/main.tsx
src/App.tsx -> src/app/App.tsx
src/router.tsx -> src/app/router.tsx
src/index.css -> src/assets/index.css
src/infrastructure/unhandled-rejection.* -> src/app/unhandled-rejection.*
src/auth/* -> src/features/auth/* (auth-context.tsx, hooks/useAuth.ts [useAuth extracted from auth-context.tsx], store/auth-state.ts, services/storage.ts)
src/components/ErrorBoundary.* -> src/shared/ui/ErrorBoundary.*
src/components/ClockDisplay.* -> src/shared/ui/ClockDisplay.*
src/api/client.* -> src/shared/lib/client.*
src/lib/form/useForm.* -> src/shared/hooks/useForm.*
src/lib/form/schemas/*.ts -> src/shared/lib/schemas/*.ts
src/infrastructure/clock.ts -> src/shared/utils/clock.ts
src/pages/<Page>.* -> src/pages/<Page>/<Page>.* (colocated tests + hooks + model)
src/__tests__/App.test.tsx -> src/app/App.test.tsx
src/__tests__/ClockDisplay.test.tsx -> src/shared/ui/ClockDisplay.test.tsx
src/__tests__/setup.ts, src/vite-env.d.ts: unchanged

## Barrel exports
- features/auth/index.ts — AuthProvider, useAuth, TokenStorage, createAuthState, AuthState
- shared/ui/index.ts — ErrorBoundary, ClockDisplay
- shared/hooks/index.ts — useForm
- shared/lib/index.ts — ApiClient, ApiError, formatApiError + all schemas
- shared/utils/index.ts — Clock
- pages/<Page>/index.ts — <Page>

## Import updates (updated in the same commit as the move)
- router.tsx: ./api/client -> ../shared/lib/client; ./auth/auth-context -> ../features/auth; ./pages/* -> ../pages/*
- main.tsx: ./auth/*, ./api/client, ./components/ErrorBoundary, ./infrastructure/unhandled-rejection, ./index.css -> new shared/app/assets paths
- pages/*: ../auth/*, ../api/client, ../lib/form/* -> ../../features/auth, ../../shared/lib/*, ../../shared/hooks/*
- auth/*: ../api/client -> ../../shared/lib/client
- tests: updated to match new colocated locations

## Sequence (each task group is green: tsc + vitest pass before commit)
TG1 shared/: create shared/, update all importers of api/, lib/, components/, infrastructure/clock, delete old locations
TG2 features/auth/: create features/auth with index.ts barrel, update importers, delete auth/
TG3 app/ + pages/ + assets/: move entry/router/pages, update imports, colocation tests, delete old locations and empty folders
TG4 validation: vitest (98 tests), tsc, eslint

## Notes
Pure directory restructure — no runtime behavior added, changed, or removed. No new logic, so no unit-test red/green cycle beyond existing tests moved with their source. Naming: components PascalCase folders/files, hooks use-camelCase, feature/utility folders kebab-case. Mutation testing N/A (no new or altered TS runtime logic; existing vitest suite is the regression gate).
