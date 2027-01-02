# Design: frontend shared form validation with zod

## Status
designed

## Source
- spec.md: openspec/changes/frontend-form-validation-20270102/spec.md

## Implementation boundary
frontend/src/lib/form/useForm.ts (new) + frontend/src/lib/form/schemas/* (new) + wiring changes in four screen hooks + test updates.

## Technical Approach
- useForm manages field state with React useState; validates on each field change and on submit using the provided zod schema.
- register(name) returns input props (name, value, onChange, onBlur) wired to the field's value and validation.
- On submit, schema.parse(values) runs; on success onSubmit(values); on failure formState.errors populated from zod ZodError.
- Server 400 details [{path, message}] are merged into formState.errors keyed by path[0], shown inline under each input.
- zod added to frontend/package.json dependencies.

## Architecture Decisions
### Decision: zod over custom plain-object rules
- Primary benefit: declarative schemas, rich error messages, type inference, small bundle.
- Trade-off: new dependency (~8kb); user approved zod.
### Decision: migrate all four forms in one slice
- Primary benefit: single shared capability proven across forms; no half-migrated state.
- Trade-off: larger diff; user approved all-forms migration.

## Domains
| Domain | Existing or New | Notes |
|--------|-----------------|-------|
| frontend/lib/form | new | useForm hook + zod schemas |
| frontend/pages/login | existing | useLoginScreen migrates to useForm |
| frontend/pages/roles | existing | useRolesScreen migrates to useForm |
| frontend/pages/permissions | existing | usePermissionsScreen migrates to useForm |
| frontend/pages/user-management | existing | useUserManagementScreen migrates to useForm |

## Data Flow & Interfaces
```
Component
   │
   ▼
register("email") ──► useForm state ──► zod schema.parse(values)
   │                                      │
   ◀──── formState.errors[field] ─────────┘
   │
   ▼
onSubmit(values) ──► screen hook ──► ApiClient.post(...)
   │                                      │
   ◀──── ApiError 400 details ────────────┘ (merged into formState.errors per field)
```

### Key Interfaces / Contracts
- `useForm<T extends z.ZodTypeAny>({ schema, defaultValues, onSubmit }): { register: (name: keyof T) => input props; handleSubmit: (e) => void; formState: { errors: Partial<Record<keyof T.infer, string>> }; setValue; reset }`
- zod schema per form: `z.object({ email: z.string().email(), password: z.string().min(1) })` etc.

## File Changes
- `frontend/src/lib/form/useForm.ts` (new) — useForm hook
- `frontend/src/lib/form/schemas/login.schema.ts` (new)
- `frontend/src/lib/form/schemas/roles.schema.ts` (new)
- `frontend/src/lib/form/schemas/permissions.schema.ts` (new)
- `frontend/src/lib/form/schemas/user-management.schema.ts` (new)
- `frontend/src/pages/useLoginScreen.ts` (modified) — uses useForm; validateLoginCredentials removed
- `frontend/src/pages/useRolesScreen.ts` (modified) — uses useForm; validateRole removed
- `frontend/src/pages/usePermissionsScreen.ts` (modified) — uses useForm; validatePermission removed
- `frontend/src/pages/useUserManagementScreen.ts` (modified) — uses useForm; validateAssignment/validateGrant removed
- `frontend/src/pages/login.model.ts` (deleted)
- `frontend/src/pages/roles.model.ts` (deleted)
- `frontend/src/pages/permissions.model.ts` (deleted)
- `frontend/src/pages/user-management.model.ts` (deleted)
- `frontend/package.json` (modified) — add zod dependency

## Risks, Migration & Rollback
- **Risks / Edge Cases:** input lag on per-field change validation (mitigated: sync zod, 2-4 fields per form); server details.path must match schema field names; non-400 errors remain form-level only; zod parse throws on invalid — catch and map to errors.
- **Migration / Rollback:** revert to per-screen validate*() by restoring model files and reverting hooks; no data migration (local state only).
- **Deploy order:** frontend deploys against existing backend; no backend changes.

## Mutation testing (scoped to this design.md target)
- Runner: stryker (frontend/stryker.conf.mjs)
- Threshold: 80% mutants killed
- Mutants written: useForm.ts (schema.parse success/failure, register field binding, error merge from server details, setValue/reset) — RED (not yet implemented; failing at design stage)
- Result: red — pending implementation

## UI/design pages (lazy ui-ux-pro-max)
- Applies: yes — targets login, roles, permissions, user management form pages. ui-ux-pro-max skill not installed in this environment; UI considerations documented inline: per-field inline errors, inline validation messages under inputs, form-level message for non-400 errors.

## Coaching
- habit-hooks: clean at <date>
- habit-hooks-review (fresh sub-agent): clean at <date>

## Links
- apply: openspec/changes/frontend-form-validation-20270102/ (pending)
