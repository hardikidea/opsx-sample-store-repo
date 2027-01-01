# Input Validation Schema Specification

## Status
specified

## Source
- proposal.md: openspec/changes/input-validation-20270101/proposal.md (proposed)

## Purpose
Define the shared validation layer: zod schema contract, validate() middleware factory, and validation-error response shape applied to Express backend requests.

## Requirements

### Requirement: validate() middleware factory

The system SHALL provide a validate(schema) Express middleware factory in backend/src/validation/.

#### Scenario: Invalid request body

- **GIVEN** a route guarded by validate(registerSchema)
- **WHEN** a POST with body { email: "not-an-email", password: "short" } is sent
- **THEN** the middleware responds 400 { error: "validation failed", details: [{ path: ["email"], message: "Invalid email" }, { path: ["password"], message: ... }] }
- **AND** the controller is not invoked

#### Scenario: Invalid request query

- **GIVEN** a route guarded by validate(querySchema) for query params
- **WHEN** a GET with ?limit=abc is sent
- **THEN** the middleware responds 400 with details [{ path: ["limit"], message: "Invalid number" }]

#### Scenario: Invalid request params

- **GIVEN** a route guarded by validate(paramsSchema) for :id
- **WHEN** a GET /rbac/roles/not-a-uuid is sent
- **THEN** the middleware responds 400 with details [{ path: ["id"], message: "Invalid uuid" }]

#### Scenario: Valid request proceeds

- **GIVEN** a route guarded by validate(schema)
- **WHEN** a request with a schema-valid body is sent
- **THEN** the middleware calls next() and the controller runs
- **AND** req.body / req.query / req.params remain available to the controller

### Requirement: zod declared dependency

The system SHALL declare zod in backend/package.json dependencies.

## Contracts / interfaces

- backend/src/validation/index.ts — exports validate(schema: ZodSchema): RequestHandler
- backend/src/validation/schemas.ts — zod schema definitions per route group
- Response shape: 400 { error: "validation failed", details: [{ path: string[], message: string }] }
- Express RequestHandler type; no req.validated* attachment; controllers read req.body/req.query/req.params

## Out of scope

- Frontend form validation
- Joi or any non-zod library
- Startup / env-config validation
- Modifying controller bodies beyond wiring validate() into routes

## Approval
- Control plane PR: pending
- Approved by: <owner> at <date>

## Links
- design.md: openspec/changes/input-validation-20270101/design.md (pending)
