# Authorization / RBAC Specification

## Status

specified

## Source

- proposal.md: specs/proposal.md (approved)

## Purpose

Define the public contracts and interfaces for role-based access control: roles, permissions, user-role assignments, user-permission assignments, JWT-embedded authorization, and six middleware guards.

## Requirements

### Requirement: manage roles (CRUD)

The system SHALL create, read, update, and delete roles. A role bundles permissions.

#### Scenario: Happy path — create a role

- **GIVEN** a valid role name and permission set
- **WHEN** POST /rbac/roles with { name, permissions }
- **THEN** HTTP 201 with the created role and its permissions

#### Scenario: Failure case — duplicate role name

- **GIVEN** a role name already exists
- **WHEN** POST /rbac/roles with that name
- **THEN** HTTP 409 with error "role already exists"

### Requirement: manage permissions (CRUD)

The system SHALL create, read, update, and delete permissions. A permission key is `resource:action`, optionally wildcard (`admin:*`) or resource-scoped (`orders:read:order-123`).

#### Scenario: Happy path — create a permission

- **GIVEN** a unique permission key
- **WHEN** POST /rbac/permissions with { key, resource, action, scope? }
- **THEN** HTTP 201 with the created permission

#### Scenario: Failure case — duplicate permission key

- **GIVEN** a permission key already exists
- **WHEN** POST /rbac/permissions with that key
- **THEN** HTTP 409 with error "permission already exists"

### Requirement: assign roles to users

The system SHALL assign and revoke roles on a user. A user may hold multiple roles.

#### Scenario: Happy path — assign a role to a user

- **GIVEN** a user and a role
- **WHEN** POST /rbac/users/{userId}/roles with { roleId }
- **THEN** HTTP 200 and the user's roles include the role

#### Scenario: Failure case — unknown role

- **GIVEN** a roleId that does not exist
- **WHEN** POST /rbac/users/{userId}/roles with that roleId
- **THEN** HTTP 404 with error "role not found"

### Requirement: grant direct permissions to users

The system SHALL grant and revoke direct user-level permissions in addition to role-based permissions.

#### Scenario: Happy path — grant a direct permission

- **GIVEN** a user and a permission
- **WHEN** POST /rbac/users/{userId}/permissions with { permissionId }
- **THEN** HTTP 200 and the user's direct permissions include the permission

### Requirement: embed roles and permissions in JWT

The system SHALL embed the user's roles and resolved permissions in the JWT at issue time (login, refresh, register).

#### Scenario: Happy path — token carries roles and permissions

- **GIVEN** a user with roles and permissions
- **WHEN** the user logs in
- **THEN** the access token payload contains `roles` and `permissions` arrays

### Requirement: enforce authorization via middleware guards

The system SHALL restrict route access using six middleware guards.

#### Scenario: requirePermission grants/denies

- **GIVEN** a JWT with permission `orders:read`
- **WHEN** requirePermission(`orders:read`) guards a route
- **THEN** access is granted; a JWT lacking it receives HTTP 403

#### Scenario: requirePermissions (all-of)

- **GIVEN** a JWT with `orders:read` and `orders:write`
- **WHEN** requirePermissions([`orders:read`, `orders:write`]) guards a route
- **THEN** access is granted; missing any one receives HTTP 403

#### Scenario: requireAnyPermission (any-of)

- **GIVEN** a JWT with `orders:read` only
- **WHEN** requireAnyPermission([`admin:*`, `orders:read`]) guards a route
- **THEN** access is granted; matching none receives HTTP 403

#### Scenario: requireRole / requireAnyRole / requireAllRoles

- **GIVEN** a JWT with roles [`user`, `editor`]
- **WHEN** requireAnyRole([`admin`, `editor`]) guards a route
- **THEN** access is granted; roles [`user`] alone receives HTTP 403

## Contracts / interfaces

- Middleware `requirePermission(permission: string)` — 403 unless the user's resolved permissions include it (wildcard and resource-scoped matching apply)
- Middleware `requirePermissions(permissions: string[])` — 403 unless all are present
- Middleware `requireAnyPermission(permissions: string[])` — 403 unless at least one is present
- Middleware `requireRole(role: string)` — 403 unless the user holds the role
- Middleware `requireAnyRole(roles: string[])` — 403 unless the user holds at least one
- Middleware `requireAllRoles(roles: string[])` — 403 unless the user holds all
- `POST /rbac/roles` — body { name, description?, permissionIds? }; response { role }
- `GET /rbac/roles` — response { roles: [role] }
- `GET /rbac/roles/:id` — response { role }
- `PATCH /rbac/roles/:id` — body { name?, description?, permissionIds? }; response { role }
- `DELETE /rbac/roles/:id` — response { ok }
- `POST /rbac/permissions` — body { key, resource, action, scope?, description? }; response { permission }
- `GET /rbac/permissions` — response { permissions: [permission] }
- `POST /rbac/users/:userId/roles` — body { roleId }; response { roles }
- `DELETE /rbac/users/:userId/roles/:roleId` — response { ok }
- `POST /rbac/users/:userId/permissions` — body { permissionId }; response { permissions }
- `DELETE /rbac/users/:userId/permissions/:permissionId` — response { ok }
- `GET /auth/me` — response { user: { id, email, roles, permissions, mfaEnrolled } }
- JWT payload: { sub, roles: string[], permissions: string[], mfaVerified? }
- Permission matching: exact key, wildcard `resource:*`, resource-scoped `resource:action:scope`

## Out of scope

- Email delivery implementation (interface only)
- Social login / OAuth providers
- HTTP-only cookie transport
- Session-based auth
- Resource-scoped enforcement at the data-layer (row-level filtering)

## Links

- design.md: specs/design.md (pending)
