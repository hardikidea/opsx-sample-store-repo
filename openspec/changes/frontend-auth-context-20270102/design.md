# Design: frontend React auth context + useAuth hook

## Status
designed

## Source
- spec.md: openspec/changes/frontend-auth-context-20270102/spec.md

## Implementation boundary
frontend/src/auth/auth-context.tsx (new) + wiring changes in main.tsx, router.tsx, and pages; test updates.

## Technical Approach
- AuthProvider constructs TokenStorage.create(), ApiClient.create(), and createAuthState() once, then exposes the AuthState surface through React context.
- useAuth() reads from context; components call it directly instead of receiving auth as a prop.
- createRouter(client) drops the auth param; RequireAuth calls useAuth() internally.
- Pages call useAuth() internally; auth prop removed from LoginPage props.

## Architecture Decisions
### Decision: context + hook over keeping AuthState props
- Primary benefit: any component reads/writes auth without prop-drilling; consistent single auth source.
- Trade-off: router + page signatures change; existing page tests must be re-wrapped in AuthProvider.
- Compatibility: reuses existing TokenStorage.create()/createNull() and ApiClient.create()/createNull(); no new dependencies.

## Domains
| Domain | Existing or New | Notes |
|--------|-----------------|-------|
| frontend/auth | existing | AuthState, TokenStorage already exist; adding context layer |
| frontend/router | existing | createRouter, RequireAuth signatures change |
| frontend/pages | existing | LoginPage auth prop removed |

## Data Flow & Interfaces
```
Component
   │
   ▼
useAuth() ──► React context ──► AuthState (createAuthState) ──► TokenStorage / ApiClient
   │                                                       │
   ◀──── isAuthenticated / getToken / login / logout ───────┘
```
- **Key Interfaces / Contracts:** `useAuth()` — `{ login(email, password): Promise<void>; logout(): Promise<void>; isAuthenticated(): boolean; getToken(): string | null; onAuthStateChange(cb): () => void }`

## File Changes
- `frontend/src/auth/auth-context.tsx` (new) — AuthProvider + useAuth() hook
- `frontend/src/main.tsx` (modified) — wrap RouterProvider in AuthProvider; construct deps once
- `frontend/src/router.tsx` (modified) — createRouter(client) drops auth param; RequireAuth uses useAuth()
- `frontend/src/pages/LoginPage.tsx` (modified) — calls useAuth(); removes auth prop
- `frontend/src/pages/LoginPage.test.tsx` (modified) — render within AuthProvider

## Risks, Migration & Rollback
- **Risks / Edge Cases:** StrictMode double-mount causing duplicate listener registration; context init race showing brief unauthenticated flash; login/logout ordering with navigation.
- **Migration / Rollback:** revert to prop-drilling by restoring auth param in router/pages; no data migration (localStorage unchanged).
- **Deploy order:** no exceptions — frontend deploys against existing backend.

## Mutation testing (scoped to this design.md target)
- Runner: stryker (frontend/stryker.conf.mjs)
- Threshold: 80% mutants killed
- Mutants written: auth-context.tsx (context value identity, listener add/remove, login/logout state transitions)
- Result: green 100% ≥ 80% mutants killed at 2027-01-02

## UI/design pages (lazy ui-ux-pro-max)
- Applies: no — auth context is a state/seam layer, no UI/design pages.

## Coaching
- habit-hooks: clean at <date>
- habit-hooks-review (fresh sub-agent): clean at <date>

## Links
- apply: openspec/changes/frontend-auth-context-20270102/ (pending)
