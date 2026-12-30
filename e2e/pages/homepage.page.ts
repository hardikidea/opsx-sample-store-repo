import { Page, Locator, expect } from "@playwright/test";
import { BasePage } from "./base.page";

/**
 * Page object for the frontend homepage.
 * Selectors use data-testid attributes so tests stay stable when
 * classes or text change.
 */
export class HomePage extends BasePage {
  readonly title: Locator;
  readonly subtitle: Locator;

  constructor(page: Page, baseURL: string) {
    super(page, baseURL);
    this.title = page.getByTestId("title");
    this.subtitle = page.getByTestId("subtitle");
  }

  async open(): Promise<void> {
    await super.open("/");
    await this.waitForPageLoad();
  }

  async assertLoaded(): Promise<void> {
    await expect(this.title).toBeVisible();
    await expect(this.subtitle).toBeVisible();
  }

  async assertTitle(expected: string): Promise<void> {
    await expect(this.title).toHaveText(expected);
  }
}
