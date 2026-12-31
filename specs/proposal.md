# Proposal: math module

## Status

proposed

## One-line summary

Add a minimal math module with add, subtract, multiply, divide, and isPositive functions, tested first via TDD.

## Problem

The repo has no application code under `src/` that demonstrates the openspec-flux TDD flow. A small vertical slice is needed to exercise proposal -> spec -> design -> apply -> archive end to end.

## Proposed change

Create `src/math.ts` exporting `add`, `subtract`, `multiply`, `divide`, `isPositive`. Create `src/math.test.ts` with tests written first (red) for each function. One capability, one seam, no unrelated refactors.

## Scope (in / out)

- In: `src/math.ts`, `src/math.test.ts`, vitest config, TS strict mode.
- Out: backend, frontend, e2e, infrastructure, mutation testing setup.

## Budgets

- proposal.md lines: 42 (max 150)

## Acceptance criteria

- [ ] One behavior, end to end
- [ ] Tests written first (red) for the seam
- [ ] No unrelated refactors bundled

## Approval

- Control plane PR: pending
- Approved by: <owner> at <date>
