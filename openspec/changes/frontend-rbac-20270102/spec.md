# Frontend RBAC Domain Specification

## Status
specified

## Source
- proposal.md: openspec/changes/frontend-rbac-20270102/proposal.md

## Purpose
Define the frontend contracts: API client, token storage, page components, routes, and auth guard for the User/Role/Permissions domain.

## Requirements

### Requirement: API client attaches Bearer token
The system SHALL provide an API client that includes Authorization: Bearer <token> on every request when a token is present in localStorage.

#### Scenario: Request includes Bearer token
- GIVEN an access token is stored in localStorage
- WHEN the client issues GET /auth/me
- THEN the request header contains Authorization: Bearer <stored token>

#### Scenario: Request omits Bearer token when none stored
- GIVEN no access token is stored in localStorage
- WHEN the client issues GET /auth/me
- THEN the request has no Authorization header

### Requirement: API client refreshes on 401
The system SHALL retry a failed request once after refreshing the access token when the API returns 401.

#### Scenario: 401 triggers refresh and retry
- GIVEN a valid refresh token is stored and GET /auth/me returns 401
- WHEN the client retries after POST /auth/refresh returns a new access token
- THEN the original request is re-sent with the new Bearer token

#### Scenario: refresh failure clears storage and redirects
- GIVEN POST /auth/refresh returns 401
- WHEN the client attempts refresh
- THEN localStorage is cleared and the browser navigates to /login

### Requirement: Token storage persists in localStorage
The system SHALL store access and refresh tokens in localStorage only.

#### Scenario: Login stores both tokens
- GIVEN POST /auth/login returns { accessToken, refreshToken }
- WHEN login completes
- THEN localStorage contains both tokens under stable keys

#### Scenario: Logout clears both tokens
- GIVEN tokens are stored in localStorage
- WHEN logout is invoked
- THEN localStorage no longer contains either token

### Requirement: Auth guard protects routes
The system SHALL redirect unauthenticated users to /login when accessing protected pages.

#### Scenario: Protected route redirects to login
- GIVEN no token is stored and the user navigates to /roles
- WHEN the route resolves
- THEN the browser navigates to /login

#### Scenario: Login page is publicly accessible
- GIVEN no token is stored and the user navigates to /login
- WHEN the route resolves
- THEN the Login page renders

### Requirement: Pages consume RBAC endpoints
The system SHALL provide pages for Login, Profile, Roles CRUD, Permissions CRUD, and User Management.

#### Scenario: Profile renders current user
- GIVEN a token is stored and GET /auth/me returns { id, email, roles, permissions, mfaEnrolled }
- WHEN the user opens /profile
- THEN the page displays the user's id, email, roles, and permissions

#### Scenario: Roles list renders from API
- GIVEN GET /rbac/roles returns { roles: [...] }
- WHEN the user opens /roles
- THEN the page lists each role's name and description

#### Scenario: User management assigns role by userId
- GIVEN the user types a userId and selects a role
- WHEN POST /rbac/users/:userId/roles is called with the roleId
- THEN the page displays the updated roles for that user

## Contracts / interfaces

- frontend/src/api/client.ts — createClient(baseUrl): ApiClient with get/post/patch/delete; Bearer token from localStorage; 401 refresh + retry
- frontend/src/auth/storage.ts — TokenStorage interface (get/set/clear access+refresh tokens); localStorage impl with create()/createNull()
- frontend/src/auth/auth-state.ts — AuthState interface (isAuthenticated, getToken, login, logout, onAuthStateChange)
- frontend/src/pages/LoginPage.tsx — email/password form, POST /auth/login, redirect to /profile
- frontend/src/pages/ProfilePage.tsx — GET /auth/me, renders user fields
- frontend/src/pages/RolesPage.tsx — list/create/get/update/delete roles via /rbac/roles/*
- frontend/src/pages/PermissionsPage.tsx — list/create permissions via /rbac/permissions
- frontend/src/pages/UserManagementPage.tsx — assign/revoke role or permission by manual userId via /rbac/users/:userId/*
- frontend/src/router.tsx — react-router-dom routes: /login, /profile, /roles, /permissions, /users; auth guard on protected routes

### Response error handling
- 400 validation errors → inline form messages
- 409 conflict (duplicate role/permission) → inline error
- 404 not found → not-found message
- 500 → generic error message

## Out of scope
- Backend changes
- Cookie-based auth
- User listing/discovery (manual userId only)
- MFA enrollment/verify UI
- Permissions update/delete

## Links
- design.md: openspec/changes/frontend-rbac-20270102/design.md (pending)
