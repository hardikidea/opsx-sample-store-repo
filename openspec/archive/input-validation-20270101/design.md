# Design: input validation schema

## Status
designed

## Source
- spec.md: openspec/changes/input-validation-20270101/spec.md (specified)

## Implementation boundary
backend/src/validation/ (new) — zod schemas + validate(schema) Express middleware factory. Wired per-route in backend/src/auth/routes.ts and backend/src/routes/health.ts before controllers. zod added to backend/package.json.

## Technical Approach
Use zod (v4, per lockfile ^4.1.12) .safeParse() inside validate(): on failure respond 400 { error: "validation failed", details: [{ path, message }] } derived from zod issue path/message; on success call next() and leave req.body/req.query/req.params untouched for controllers.

## Architecture Decisions

### Decision: middleware factory over manual parse in controllers
- Primary benefit: single shared gate, consistent 400 shape, controllers unchanged
- Trade-off: routes must be edited to insert validate() before each controller
- Compatibility: follows existing middleware pattern (security-headers, rate-limit) in backend/src/middleware/

### Decision: validate() gates only; controllers keep req.body casts
- Primary benefit: minimal controller diff, no Request extension typing
- Trade-off: TypeScript does not enforce schema<->cast alignment; validation is the runtime gate
- Compatibility: controllers already read req.body as { ... }; parse() runs first and 400s on mismatch

### Decision: zod over joi
- Primary benefit: zod already in lockfile (^4.1.12), TS-first schema inference
- Trade-off: new declared dependency in backend/package.json
- Compatibility: frontend already uses zod; consistent stack

## Data Flow & Interfaces

```text
<HTTP Request>
       │
       ▼
express.json() ───► body parsed (already in app.ts / router)
       │
       ▼
validate(schema) ─┬─ invalid → 400 { error, details }
                  │
                  └─ valid → next() → controller (reads req.body)
```

- Key Interfaces / Contracts: `validate(schema: ZodSchema): RequestHandler`; zod `ZodSchema` per route group; error shape `{ error: "validation failed", details: [{ path: string[], message: string }] }`.

## File Changes
- backend/src/validation/index.ts (new) — validate() middleware factory
- backend/src/validation/schemas.ts (new) — zod schemas per route group
- backend/src/auth/routes.ts (modified) — insert validate() per route
- backend/src/routes/health.ts (modified) — insert validate() where meaningful
- backend/package.json (modified) — add zod dependency
- backend/package-lock.json (modified) — lockfile update

## Risks, Migration & Rollback

- Risks / Edge Cases: zod v4 API drift vs v3 examples; validate() placed before express.json() leaves req.body undefined; health GET routes have no body to validate (no-op); schema<->controller cast mismatch not caught by TS
- Mitigation: express.json() already runs before routes in app.ts and router; write tests against zod v4 API; skip validate() on health GET routes; mutation tests cover schema logic
- Migration / Rollback: remove validate() calls from route files, delete backend/src/validation/, remove zod from package.json; no data migration

## Mutation testing (scoped to this design.md target)

- Runner: stryker (see stryker.conf.mjs)
- Threshold: 80% mutants killed on backend/src/validation/** (re-scope mutate[] to include src/validation/**)
- Mutants written: during apply stage (TDD red/green/refactor) — red here, green during apply
- Result: pending

## UI/design pages (lazy ui-ux-pro-max)

- Applies: no — backend-only change, no rendered UI pages
- ui-ux-pro-max: not required

## Coaching
- habit-hooks: pending (apply stage)
- habit-hooks-review (fresh sub-agent): pending (apply stage)

## Approval
- Control plane PR: pending
- Approved by: <owner> at <date>

## Links
- apply: openspec/changes/input-validation-20270101/ (pending)
