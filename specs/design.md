# Design: e2e Playwright Page Object Model

## Status

designed

## Source

- e2e/ package.json, playwright.config.ts, pages/, fixtures/, tests/ (implemented)

## Implementation boundary

End-to-end test surface for the frontend homepage (BASE_URL) and backend /health API (BACKEND_URL), driven by environment (dev/prod) via .env.development / .env.production.

## Design

- playwright.config.ts: projects chromium/firefox/webkit; baseURL from E2E_ENV; trace and screenshot on failure only.
- helpers/env.ts: loads .env -> .env.{NODE_ENV} -> .env.{NODE_ENV}.local without overriding shell vars; exports E2E_ENV (BASE_URL, BACKEND_URL, HEADLESS).
- pages/base.page.ts: open(path), waitForPageLoad(), root locator shared by all pages.
- pages/homepage.page.ts: data-testid selectors (title, subtitle, app); assertLoaded(), assertTitle().
- pages/health.page.ts: dedicated APIRequestContext at BACKEND_URL; assertHealthy() (status 200, body { status: ok }).
- fixtures/test-fixtures.ts: test.extend injects homePage, healthPage, backend (isolated APIRequestContext per test).
- tests/homepage.spec.ts, tests/health.spec.ts: behavioral specs through public seams.
- e2e/package.json scripts: e2e, e2e:dev, e2e:prod, e2e:headed, e2e:ui, e2e:report, e2e:chromium|firefox|webkit, e2e:ci.

Seam under test: public UI (data-testid) and public API (/health JSON), never internals or private methods.

## Accessibility (accessibility-wcag)

- Selectors anchored to data-testid or ARIA roles; never CSS classes, visible text, or position.
- Each page object names locators by user-facing purpose (submitButton, not btn1).
- Assert role + accessible name where a sighted user would perceive intent.
- WCAG 2.1 AA checklist applied: keyboard reachable, visible focus indicator, contrast, associated labels, unique h1, heading hierarchy, lang attribute.

## Mutation testing (scoped to this design.md target)

- Not applicable: e2e/ is test infrastructure, not production source; stryker scope excludes e2e/.

## UI/design pages (lazy ui-ux-pro-max)

- Applies: no — e2e is test infrastructure, not rendered product UI.
- ui-ux-pro-max: not required.

## Coaching

- habit-hooks: clean (e2e package passes lint gate).
- habit-hooks-review (fresh sub-agent): pending.

## Links

- apply: e2e/ (complete)
- accessibility-wcag skill: openspec-store/skills/import/accessibility-wcag/SKILL.md
