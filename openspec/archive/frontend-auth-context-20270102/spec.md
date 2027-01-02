# Spec: frontend React auth context + useAuth hook

## Status
specified

## Source
- proposal.md: openspec/changes/frontend-auth-context-20270102/proposal.md

## Purpose
Define the contracts for a React-integrated auth context and useAuth() hook that replaces AuthState prop-drilling across the router, RequireAuth, and pages.

## Requirements

### Requirement: useAuth hook surface
The system SHALL expose a useAuth() hook returning { login, logout, isAuthenticated, getToken, onAuthStateChange }.

#### Scenario: Hook returns full auth surface
- GIVEN AuthProvider is mounted with a TokenStorage holding no token
- WHEN a component calls useAuth()
- THEN it receives login, logout, isAuthenticated, getToken, onAuthStateChange
- AND isAuthenticated() returns false, getToken() returns null

#### Scenario: Login updates context state
- GIVEN AuthProvider is mounted; useAuth() is called in a component
- WHEN login(email, password) succeeds and stores an access token
- THEN isAuthenticated() returns true and getToken() returns the stored token
- AND onAuthStateChange listeners are notified with true

#### Scenario: Logout clears context state
- GIVEN AuthProvider is mounted with a stored access token; isAuthenticated() returns true
- WHEN logout() is invoked
- THEN isAuthenticated() returns false, getToken() returns null, storage is cleared
- AND onAuthStateChange listeners are notified with false

### Requirement: Context replaces AuthState props
The system SHALL provide auth via React context so pages and RequireAuth do not receive auth as a prop.

#### Scenario: RequireAuth reads from context
- GIVEN RequireAuth renders within AuthProvider with no token
- WHEN the protected route resolves
- THEN the user is redirected to /login
- AND RequireAuth receives no auth prop

#### Scenario: Page reads auth via hook
- GIVEN LoginPage renders within AuthProvider
- WHEN the component mounts
- THEN it calls useAuth() internally and receives no auth prop

## Contracts / interfaces

- frontend/src/auth/auth-context.tsx — AuthProvider({children}) + useAuth() hook; internal createAuthState-backed state exposed via React context
- frontend/src/auth/auth-state.ts — unchanged; still provides createAuthState() and AuthState interface (used internally by the provider)
- frontend/src/main.tsx — wraps RouterProvider in AuthProvider; constructs TokenStorage + ApiClient + createAuthState once
- frontend/src/router.tsx — createRouter(client) drops the auth param; RequireAuth reads auth from context via useAuth()
- frontend/src/pages/LoginPage.tsx — calls useAuth() internally; no auth prop
- frontend/src/pages/ProfilePage.tsx — unchanged (already uses client only)
- frontend/src/pages/RolesPage.tsx — unchanged (already uses client only)
- frontend/src/pages/PermissionsPage.tsx — unchanged (already uses client only)
- frontend/src/pages/UserManagementPage.tsx — unchanged (already uses client only)

### Out of scope
- Client data caching / shared query cache
- New API endpoints or backend changes
- Cookie-based auth or MFA UI
- Zustand, Redux, or any new dependency

## Links
- design.md: openspec/changes/frontend-auth-context-20270102/design.md (pending)
