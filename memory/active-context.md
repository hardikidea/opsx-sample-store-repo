objectives:

- Configure prettier + eslint hooks in opsx-sample-store-repo pre-commit
- Validate all tests (unit vitest + e2e playwright)
- Commit + push both repos
- Revalidate hooks + rules after push

blockers:

- e2e health API tests cannot run: backend server fails to start due to pre-existing ESM build issue (dist/app imported without extension) — unrelated to hook/lint config

progress:

- added root eslint.config.js (flat config, ignores .stryker-tmp/backend/frontend/e2e/projections)
- added root .prettierrc + .prettierignore (sub-packages + read-only projections ignored)
- added eslint 9.39.5 + @eslint/js + globals + typescript-eslint to root devDependencies
- wired pre-commit: prettier --check (staged) -> eslint --max-warnings 0 -> habit-hooks check
- updated package.json scripts: lint, lint:fix, format, format:check, test:e2e, test:e2e:ci, test:all
- prettier --check: PASS
- eslint --max-warnings 0: PASS
- habit-hooks check: PASS (snooze.json is {})
- vitest run: PASS (11 tests)
- e2e: playwright + Chromium installed; 4/9 pass (chromium homepage); health API fails (backend server down, pre-existing)

pending:

- commit + push opsx-sample-store-repo
- commit + push openspec-store (no changes, verify clean)
- revalidate hooks + rules post-push

last updated: 2026-12-31
