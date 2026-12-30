import { Page, APIRequestContext, expect } from "@playwright/test";
import { BasePage } from "./base.page";

/**
 * Page object for the backend health API.
 * Wraps APIRequestContext so API assertions look like page assertions.
 */
export class HealthPage extends BasePage {
  private readonly request: APIRequestContext;

  constructor(page: Page, baseURL: string, request: APIRequestContext) {
    super(page, baseURL);
    this.request = request;
  }

  async getHealth() {
    return this.request.get("/health");
  }

  async assertHealthy(): Promise<void> {
    const response = await this.getHealth();
    expect(response.ok()).toBeTruthy();
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body).toMatchObject({ status: "ok" });
  }

  async assertUnhealthy(expectedStatus: number): Promise<void> {
    const response = await this.getHealth();
    expect(response.status()).toBe(expectedStatus);
  }
}
