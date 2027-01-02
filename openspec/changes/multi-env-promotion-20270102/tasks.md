# Tasks: Multi-environment promotion (multi-env-promotion-20270102)

## Status: proposed

## Source

- design.md: openspec/changes/multi-env-promotion-20270102/design.md

## TG1 — Promotion script foundation (GREEN)

- [ ] 1.1 Write failing test: parity check detects env var differences — red (vitest)
- [ ] 1.2 Implement PromotionChecker with checkParity/detectDrift/gatePromotion — green
- [ ] 1.3 Verify: tsc + eslint clean — commit

## TG2 — CI step + config baselines (GREEN)

- [ ] 2.1 Create config/environments/<env>.env.example baselines — Verify: files exist
- [ ] 2.2 Add CI workflow step for promotion check — Verify: workflow parses
- [ ] 2.3 Wire script into CI on PRs to main/release — Verify: CI step runs
- [ ] 2.4 Verify: tsc + vitest green — commit

## TG3 — Validation gate

- [ ] 3.1 tsc clean — Verify: tsc --noEmit
- [ ] 3.2 eslint --max-warnings 0 clean — Verify: eslint
- [ ] 3.3 habit-hooks check — Verify: clean (exit 0); snooze.json {}
- [ ] 3.4 stryker mutation ≥ 80% — Verify: on design.md targets
- [ ] 3.5 All vitest tests green — Verify: full backend suite
- [ ] 3.6 habit-hooks-review sub-agent — Verify: CLEAN verdict
- [ ] 3.7 Commit with semantic-commits prefix feat(promotion): — green commit
- [ ] 3.8 Deploy gate: human integrates and deploys to dev — awaiting human deploy

## Last applied commit

- none

## Mutation gate result

- pending
