# Tasks: math module

## Status

planned

## Source

- spec.md: specs/spec.md (approved)
- design.md: specs/design.md (pending)

## 1. Foundation & Interfaces

- [ ] 1.1 Define public interfaces in `src/math.ts` (add, subtract, multiply, divide, isPositive) — Verify: `tsc --noEmit` passes
- [ ] 1.2 Configure vitest for `src/**/*.test.ts` — Verify: `npm test` discovers tests

## 2. Core Behavior & Tests

- [ ] 2.1 Implement `add` with red-green TDD — Verify: `math.add` tests pass
- [ ] 2.2 Implement `subtract` with red-green TDD — Verify: `math.subtract` tests pass
- [ ] 2.3 Implement `multiply` with red-green TDD — Verify: `math.multiply` tests pass
- [ ] 2.4 Implement `divide` with zero-division guard — Verify: `math.divide` tests pass, throws on divide by zero
- [ ] 2.5 Implement `isPositive` — Verify: `math.isPositive` tests pass
- [ ] 2.6 Add edge-case and error-handling tests from `spec.md` scenarios — Verify: negative/boundary tests pass

## 3. Verification & Documentation

- [ ] 3.1 Verify all `spec.md` scenarios against implementation — Verify: full test suite passes, `openspec validate --strict` clean
- [ ] 3.2 Run habit-hooks check — Verify: `habit-hooks check --config .habit-hooks/config.toml` clean
- [ ] 3.3 Run mutation testing (stryker ≥80%) — Verify: mutants killed at threshold
- [ ] 3.4 Commit with semantic-commits prefix — Verify: `git log --oneline -1` shows `feat:` prefix
