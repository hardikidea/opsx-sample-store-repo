import { Page, Locator } from "@playwright/test";

/**
 * Base page object. Every page in the app extends this, so shared
 * actions (open, url assertions) live in one place.
 */
export abstract class BasePage {
  protected readonly page: Page;
  protected readonly baseURL: string;

  constructor(page: Page, baseURL: string) {
    this.page = page;
    this.baseURL = baseURL;
  }

  async open(path: string = "/"): Promise<void> {
    await this.page.goto(`${this.baseURL}${path}`);
  }

  get root(): Locator {
    return this.page.locator("body");
  }

  async waitForPageLoad(): Promise<void> {
    await this.root.waitFor({ state: "visible" });
  }
}
