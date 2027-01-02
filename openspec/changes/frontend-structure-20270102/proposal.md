# Proposal: frontend feature-sliced directory structure

## Status
proposed

## One-line summary
Restructure frontend/src from flat domain folders into a feature-sliced layout (app/, pages/, features/, shared/, assets/) with barrel index.ts exports and unidirectional imports, per the react-directory-structure skill.

## Problem
frontend/src is organized by technical layer (auth/, components/, api/, lib/, pages/, infrastructure/) with deep relative imports across layers and no public API boundaries. Adding features risks cross-domain spaghetti imports and unclear ownership.

## Proposed change
- app/: main.tsx, App.tsx, router.tsx, unhandled-rejection.ts (entry, providers, router)
- pages/: thin route views, each in its own folder with an index.ts barrel (LoginPage, ProfilePage, RolesPage, PermissionsPage, UserManagementPage)
- features/auth: isolated auth domain (auth-context, hooks/useAuth, store/auth-state, services/storage) with index.ts barrel
- shared/: ui (ErrorBoundary, ClockDisplay), hooks (useForm), lib (ApiClient + zod schemas), utils (Clock)
- assets/: index.css
- Move tests next to their source (colocation); keep __tests__/setup.ts for vitest setup
- Update all imports to the new layout; unidirectional flow app -> pages -> features -> shared; no cross-feature deep imports (always via feature index.ts)

## Scope (in / out)
- In: frontend/src restructure, all import updates, barrel exports, test colocation
- Out: no runtime behavior change, no new features, no backend changes

## Budgets
- proposal.md lines: max 150
- design.md lines: max 250

## Acceptance criteria
- [ ] AC1: src/ matches feature-sliced layout — Verify: directory listing
- [ ] AC2: all imports resolve via new paths; app/ -> pages -> features -> shared only — Verify: tsc + lint
- [ ] AC3: every feature/shared folder has index.ts barrel exporting public API only — Verify: source inspection
- [ ] AC4: all existing vitest tests pass (98 tests, no test added or removed) — Verify: frontend/npm test
- [ ] AC5: habit-hooks clean (pre-approved placeholder gap if it errors out) — Verify: habit-hooks check

## Approval
- Control plane PR: pending
- Approved by: <owner> at <date>
