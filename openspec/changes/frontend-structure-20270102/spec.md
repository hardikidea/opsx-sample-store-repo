# Spec: frontend feature-sliced directory structure

## Status
specified

## Source
- proposal.md: openspec/changes/frontend-structure-20270102/proposal.md

## Purpose
Define the target frontend/src layout and public import contracts so all modules resolve after the restructure.

## Directory layout
- src/app/ — main.tsx, App.tsx, router.tsx, unhandled-rejection.ts (+ App.test.tsx)
- src/pages/<Page>/ — index.ts, <Page>.tsx, screen hooks, model, tests (LoginPage, ProfilePage, RolesPage, PermissionsPage, UserManagementPage)
- src/features/auth/ — index.ts, auth-context.tsx, hooks/useAuth.ts, store/auth-state.ts, services/storage.ts (+ tests)
- src/shared/ui/ — index.ts, ErrorBoundary.tsx, ClockDisplay.tsx (+ tests)
- src/shared/hooks/ — index.ts, useForm.ts (+ test)
- src/shared/lib/ — index.ts, client.ts (+ test), schemas/*.ts
- src/shared/utils/ — index.ts, clock.ts
- src/assets/ — index.css
- src/__tests__/setup.ts, src/vite-env.d.ts (unchanged locations)

## Contracts / interfaces
- src/app/router.tsx imports: ../shared/lib/client, ../features/auth, ../pages/<Page>
- src/app/main.tsx imports: ./router, ../shared/lib/client, ../features/auth, ../shared/ui, ./unhandled-rejection, ./assets/index.css
- src/features/auth/index.ts exports: AuthProvider, useAuth, TokenStorage, createAuthState, type AuthState
- src/pages/<Page>/index.ts exports: <Page> (named + default)
- src/shared/ui/index.ts exports: ErrorBoundary, ClockDisplay
- src/shared/hooks/index.ts exports: useForm
- src/shared/lib/index.ts exports: ApiClient, ApiError, formatApiError, loginSchema, rolesSchema, permissionsSchema, assignRoleSchema, grantPermissionSchema
- src/shared/utils/index.ts exports: Clock

## Import direction (enforced)
app/ -> pages/ -> features/ -> shared/. No imports from pages/ into features/. No deep imports into a feature — always via its index.ts.

## Links
- design.md: openspec/changes/frontend-structure-20270102/design.md (pending)
