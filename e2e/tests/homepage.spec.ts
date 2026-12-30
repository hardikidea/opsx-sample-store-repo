import { test, expect } from "../fixtures/test-fixtures";

test.describe("frontend homepage", () => {
  test("loads and shows title and subtitle", async ({ homePage }) => {
    await homePage.open();
    await homePage.assertLoaded();
    await homePage.assertTitle("opsx-sample-store-repo");
  });

  test("renders the app root element", async ({ page, homePage }) => {
    await homePage.open();
    await expect(homePage.root).toBeVisible();
    await expect(page.getByTestId("app")).toBeVisible();
  });
});
