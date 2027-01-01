import { describe, it, expect, beforeEach } from "vitest";
import { StartupLoader } from "../startup-loader.js";

describe("startupLoader.loadSecrets", () => {
  beforeEach(() => {
    delete process.env.LOADER_TEST_KEY;
    delete process.env.ENVIRONMENT;
  });

  it("fetches secrets and injects them into process.env", async () => {
    process.env.ENVIRONMENT = "staging";
    const loader = StartupLoader.createNull({ LOADER_TEST_KEY: "loader-value" });
    await loader.loadSecrets();
    expect(process.env.LOADER_TEST_KEY).toBe("loader-value");
    delete process.env.ENVIRONMENT;
  });

  it("throws when the vault is unreachable (fail fast)", async () => {
    process.env.ENVIRONMENT = "staging";
    const loader = StartupLoader.createNull({}, true);
    await expect(loader.loadSecrets()).rejects.toThrow("vault unreachable");
    delete process.env.ENVIRONMENT;
  });

  it("throws when ENVIRONMENT is not set", async () => {
    const loader = StartupLoader.createNull({});
    await expect(loader.loadSecrets()).rejects.toThrow(
      "ENVIRONMENT is required to load secrets",
    );
  });
});
