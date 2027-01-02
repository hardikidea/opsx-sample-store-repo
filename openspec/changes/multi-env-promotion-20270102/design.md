# Design: Multi-environment promotion — env parity and drift detection

## Status

designed

## Source

- spec.md: openspec/changes/multi-env-promotion-20270102/spec.md (approved)

## Implementation boundary

Backend script + CI step; no runtime service changes; reads env files and compares against committed baseline.

## Technical approach

- Stack: TypeScript (ts-node/tsx), vitest + stryker
- Script: `scripts/promote-env.ts` — checks parity, drift, gates; exits non-zero on failure
- Baseline: committed `config/environments/<env>.env.example` as source of truth
- Exclusions: allowlist for legitimate env-specific values (e.g. DATABASE_URL)
- CI: add step to `.github/workflows/` that runs the script on PRs to main/release
- Nullables: create()/createNull() for file system and env reading; no vi.mock

## Architecture Decisions

### Decision: script + CI step

- Benefit: runs locally and in CI; consistent checks
- Trade-off: requires env files accessible in CI

### Decision: committed baseline as source of truth

- Benefit: drift detectable without live environment access
- Trade-off: baseline must be kept in sync manually

## Data Flow & Interfaces

```text
CI (PR to main/release)
        │
        ▼
scripts/promote-env.ts ─────► read env files ─────► compare vs baseline ─────► pass/fail
```

- Key Interfaces / Contracts: `PromotionChecker`, `ParityResult`, `DriftResult`, `GateResult` (spec.md)

## File Changes

- `scripts/promote-env.ts` (new) — promotion/drift/parity checker
- `scripts/__tests__/promote-env.test.ts` (new) — vitest tests written first (red)
- `.github/workflows/environment-promotion.yml` (new) — CI step
- `config/environments/` (new) — committed env baselines

## Risks, Migration & Rollback

- Risks: false positives on legitimate env-specific values; CI needs env file access; baseline drift
- Migration: none
- Rollback: remove script, CI step, config directory

## Mutation testing (scoped to this design.md target)

- Runner: stryker (backend/stryker.conf.mjs)
- Threshold: 80% mutants killed
- Mutants written: red (not yet implemented)
- Targets: parity comparison, drift detection, gate logic

## UI/design pages (lazy ui-ux-pro-max)

- Applies: no — script and CI only, no rendered UI pages
- ui-ux-pro-max: not required

## Coaching

- habit-hooks: clean
- habit-hooks-review: pending

## Links

- apply: openspec/changes/multi-env-promotion-20270102/ (pending)
