import { test as base, type APIRequestContext } from "@playwright/test";
import { request as newRequestContext } from "playwright";
import { HomePage } from "../pages/homepage.page";
import { HealthPage } from "../pages/health.page";
import { E2E_ENV } from "../helpers/env";

type E2EFixtures = {
  homePage: HomePage;
  healthPage: HealthPage;
  backend: APIRequestContext;
};

export const test = base.extend<E2EFixtures>({
  backend: async ({}, use) => {
    const context = await newRequestContext.newContext({
      baseURL: E2E_ENV.BACKEND_URL,
    });
    await use(context);
    await context.dispose();
  },
  homePage: async ({ page }, use) => {
    await use(new HomePage(page, E2E_ENV.BASE_URL));
  },
  healthPage: async ({ page, backend }, use) => {
    await use(new HealthPage(page, E2E_ENV.BACKEND_URL, backend));
  },
});

export { expect } from "@playwright/test";
