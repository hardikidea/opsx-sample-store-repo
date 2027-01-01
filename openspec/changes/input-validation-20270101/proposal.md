# Proposal: input validation schema

## Status
proposed

## One-line summary
Add a shared Zod validation layer to the Express backend that validates request body/query/params for all backend routes via a validate() middleware factory.

## Problem
Controllers cast req.body / req.query / req.params with `as { ... }` and no schema validation, so malformed input reaches services and surfaces as 500s or silent failures. No shared validation layer exists: zod is present in the lockfile but undeclared in backend/package.json.

## Proposed change
Add backend/src/validation/ with zod schemas and a validate(schema) Express middleware factory. Apply validate() per-route before the controller. Invalid input returns 400 { error: "validation failed", details: [{ path, message }] }. Valid input proceeds; controllers keep reading req.body / req.query / req.params.

## Scope (in / out)
- In: zod schemas, validate() middleware, per-route wiring on auth + health routes, zod declared in backend/package.json, stryker re-scoped to backend/src/validation/**.
- Out: frontend form validation, Joi, startup/env-config validation.

## Budgets
- proposal.md lines: ~50 (max 150)

## Acceptance criteria
- [ ] validate(schema) returns 400 with details for invalid body/query/params
- [ ] valid requests proceed to controller unchanged
- [ ] zod declared in backend/package.json dependencies
- [ ] mutation score >= 80% on backend/src/validation/**

## Approval
- Control plane PR: pending
- Approved by: <owner> at <date>
