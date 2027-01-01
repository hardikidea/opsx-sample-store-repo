# Tasks: security-headers

## Status
planned

## Source
- spec.md: openspec/changes/security-headers-20270101/spec.md (specified)
- design.md: openspec/changes/security-headers-20270101/design.md (designed)

## 1. Foundation & Dependencies

- [ ] 1.1 Add `helmet` and `cors` to `backend/package.json` — Verify: `npm install` succeeds, lockfile updated
- [ ] 1.2 Create `backend/src/middleware/security-headers.ts` module skeleton — Verify: TypeScript compiles, module exports `securityHeaders()`

## 2. Tests (TDD Red)

- [ ] 2.1 Write failing test: CSP header present in production — Verify: test fails before implementation
- [ ] 2.2 Write failing test: relaxed CSP in development — Verify: test fails before implementation
- [ ] 2.3 Write failing test: CORS headers with credentials — Verify: test fails before implementation
- [ ] 2.4 Write failing test: CORS rejects disallowed origin — Verify: test fails before implementation
- [ ] 2.5 Write failing test: security headers (nosniff, referrer-policy, frameguard) — Verify: test fails before implementation
- [ ] 2.6 Write failing test: HSTS only in production — Verify: test fails before implementation

## 3. Implementation (TDD Green)

- [ ] 3.1 Implement `securityHeaders()` middleware — Verify: all red tests pass
- [ ] 3.2 Wire `securityHeaders()` into `backend/src/app.ts` as first middleware — Verify: app starts, middleware in stack order
- [ ] 3.3 Refactor on green bar, behavior unchanged — Verify: all tests still pass

## 4. Verification & Coaching

- [ ] 4.1 `habit-hooks check` clean — Verify: no structural smells
- [ ] 4.2 Fresh `habit-hooks-review` sub-agent — Verify: correctness, design, edge cases clean
- [ ] 4.3 `stryker run` scoped to security-headers middleware, threshold >= 80% — Verify: mutant kill rate >= 80%
- [ ] 4.4 Full backend test suite passes — Verify: `npm test` in backend passes
- [ ] 4.5 Commit with semantic-commits prefix — Verify: `git log` shows `feat: <summary>`

## 5. Deploy Gate

- [ ] 5.1 Deploy gate: a human integrates and deploys security-headers — Verify: production responses carry security headers. Do not start any subsequent change group.
