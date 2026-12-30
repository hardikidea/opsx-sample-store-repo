import { test } from "../fixtures/test-fixtures";

test.describe("backend health API", () => {
  test("returns status ok", async ({ healthPage }) => {
    await healthPage.assertHealthy();
  });
});
