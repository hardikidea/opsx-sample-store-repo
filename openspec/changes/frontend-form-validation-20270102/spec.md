# Spec: frontend shared form validation with zod

## Status
specified

## Source
- proposal.md: openspec/changes/frontend-form-validation-20270102/proposal.md

## Purpose
Define the contracts for a reusable form-validation capability (useForm hook + zod schemas) applied to all four frontend forms, with per-field on-change and on-submit validation and server 400 error mapping.

## Requirements

### Requirement: useForm hook contract
The system SHALL expose a useForm({ schema, defaultValues, onSubmit }) hook returning { register, handleSubmit, formState: { errors }, setValue, reset }.

#### Scenario: register binds an input to a schema field
- GIVEN a form using useForm with a zod schema
- WHEN register("email") is applied to an input
- THEN the input receives onChange/onBlur/value/name props tied to the email field

#### Scenario: validation runs on field change
- GIVEN a form with schema requiring email
- WHEN the user types into the email field
- THEN formState.errors.email is set when invalid, cleared when valid

#### Scenario: validation runs on submit
- GIVEN a form with invalid fields
- WHEN handleSubmit is invoked
- THEN onSubmit is not called; formState.errors contains field errors

#### Scenario: onSubmit receives validated values
- GIVEN a form with all valid fields
- WHEN handleSubmit is invoked
- THEN onSubmit is called with the validated field values

### Requirement: server 400 error mapping
The system SHALL map ApiError 400 details [{path, message}] to per-field errors shown inline.

#### Scenario: server details map to fields
- GIVEN a form submission returns ApiError 400 with details [{path:["email"], message:"..."}]
- THEN formState.errors.email shows the server message inline under the email input

## Contracts / interfaces

- frontend/src/lib/form/useForm.ts — useForm({ schema: ZodSchema, defaultValues, onSubmit }) -> { register, handleSubmit, formState: { errors }, setValue, reset }
- frontend/src/lib/form/schemas/login.schema.ts — zod schema for login (email, password)
- frontend/src/lib/form/schemas/roles.schema.ts — zod schema for roles (name, description?)
- frontend/src/lib/form/schemas/permissions.schema.ts — zod schema for permissions (key, resource, action)
- frontend/src/lib/form/schemas/user-management.schema.ts — zod schema for user management (userId, roleId/permissionId)
- frontend/src/pages/useLoginScreen.ts — uses useForm + login.schema; validateLoginCredentials removed
- frontend/src/pages/useRolesScreen.ts — uses useForm + roles.schema; validateRole removed
- frontend/src/pages/usePermissionsScreen.ts — uses useForm + permissions.schema; validatePermission removed
- frontend/src/pages/useUserManagementScreen.ts — uses useForm + user-management.schema; validateAssignment/validateGrant removed

### Out of scope
- ProfilePage (read-only, no form)
- New API endpoints or backend changes
- Cross-field async validation
- Client data caching / query cache

## Links
- design.md: openspec/changes/frontend-form-validation-20270102/design.md (pending)
