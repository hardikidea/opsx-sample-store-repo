import { test as base, type APIRequestContext } from '@playwright/test';
import { request as newRequestContext } from 'playwright';
import { HomePage } from '../pages/homepage.page';
import { HealthPage } from '../pages/health.page';
import { E2E_ENV } from '../helpers/env';

type E2EFixtures = {
  homePage: HomePage;
  healthPage: HealthPage;
  backend: APIRequestContext;
  /** Credentials for the three seeded e2e users. */
  credentials: {
    admin: { email: string; password: string };
    viewer: { email: string; password: string };
    regular: { email: string; password: string };
  };
  /** Bearer token for the seeded admin user. */
  adminToken: string;
  /** Bearer token for the seeded viewer user. */
  viewerToken: string;
  /** Bearer token for the seeded regular user. */
  regularToken: string;
  /** Register cleanup callbacks to run after each test (test isolation). */
  cleanup: Array<() => Promise<void>>;
};

const E2E_PASSWORD = 'E2e.Test.Password123!';

async function login(request: APIRequestContext, email: string, password: string): Promise<string> {
  const res = await request.post('/auth/login', {
    data: { email, password },
  });
  if (!res.ok()) {
    const body = await res.json().catch(() => ({}));
    throw new Error(`login failed for ${email}: ${res.status()} ${JSON.stringify(body)}`);
  }
  const body = await res.json();
  return body.accessToken as string;
}

export const test = base.extend<E2EFixtures>({
  backend: async ({}, use) => {
    const context = await newRequestContext.newContext({
      baseURL: E2E_ENV.BACKEND_URL,
    });
    await use(context);
    await context.dispose();
  },
  credentials: async ({}, use) => {
    await use({
      admin: { email: 'admin@example.com', password: E2E_PASSWORD },
      viewer: { email: 'viewer@example.com', password: E2E_PASSWORD },
      regular: { email: 'regular@example.com', password: E2E_PASSWORD },
    });
  },
  adminToken: async ({ backend, credentials }, use) => {
    await use(await login(backend, credentials.admin.email, credentials.admin.password));
  },
  viewerToken: async ({ backend, credentials }, use) => {
    await use(await login(backend, credentials.viewer.email, credentials.viewer.password));
  },
  regularToken: async ({ backend, credentials }, use) => {
    await use(await login(backend, credentials.regular.email, credentials.regular.password));
  },
  homePage: async ({ page }, use) => {
    await use(new HomePage(page, E2E_ENV.BASE_URL));
  },
  healthPage: async ({ page, backend }, use) => {
    await use(new HealthPage(page, E2E_ENV.BASE_URL, backend));
  },
  cleanup: async ({}, use) => {
    const callbacks: Array<() => Promise<void>> = [];
    await use(callbacks);
    // Run cleanup in reverse order so dependent resources go first.
    for (let i = callbacks.length - 1; i >= 0; i--) {
      try {
        await callbacks[i]();
      } catch {
        // Swallow cleanup errors so they don't mask test failures.
      }
    }
  },
});

export { expect } from '@playwright/test';
