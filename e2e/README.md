# e2e

End-to-end tests for opsx-sample-store-repo using Playwright with the Page Object Model.

## Layout

```
e2e/
├── package.json        # all shell commands as npm scripts
├── playwright.config.ts# test config, driven by env vars
├── .env.example        # committed env template (copy to .env)
├── .env                # local env, gitignored
├── tsconfig.json
├── helpers/env.ts      # loads .env, exports E2E_ENV
├── pages/              # page objects (BasePage + one page per feature)
├── fixtures/           # Playwright fixtures wiring page objects
└── tests/              # spec files
```

## Conventions

- Follows the same per-directory `package.json` + scripts convention as `backend/` and `frontend/`.
- Configuration lives in env, not code: `BASE_URL`, `BACKEND_URL`, `HEADLESS`.
- Copy `.env.example` to `.env` and adjust values for your environment.

## Commands (all in `e2e/package.json`)

| Command | What it does |
|---|---|
| `npm run e2e:install` | Install Playwright browsers |
| `npm run e2e` | Run all tests headless |
| `npm run e2e:headed` | Run tests in headed browser |
| `npm run e2e:debug` | Run in debug mode |
| `npm run e2e:ui` | Run with Playwright UI |
| `npm run e2e:report` | Open the last HTML report |
| `npm run e2e:codegen` | Generate tests by recording |
| `npm run e2e:chromium` / `firefox` / `webkit` | Run a single browser project |

Override env at runtime if needed:

```sh
BASE_URL=http://localhost:5173 BACKEND_URL=http://localhost:3000 npm run e2e
```

## Page Object Model

- `pages/base.page.ts` — shared actions (`open`, `waitForPageLoad`)
- `pages/homepage.page.ts` — frontend homepage assertions
- `pages/health.page.ts` — backend `/health` API assertions
- `fixtures/test-fixtures.ts` — injects page objects into tests via `test.extend`

Run against local dev servers:

```sh
# terminal 1
cd backend && npm run dev
# terminal 2
cd frontend && npm run dev
# terminal 3
cd e2e && npm run e2e
```
