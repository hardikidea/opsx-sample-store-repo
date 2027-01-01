import { describe, it, expect } from "vitest";
import { SecretProvider } from "../secret-provider.js";

describe("SecretProvider.fetch", () => {
  it("returns parsed key/value pairs from the secret JSON", async () => {
    const provider = SecretProvider.createNull({
      DATABASE_URL: "mysql://db",
      JWT_SECRET: "s3cret",
    });
    const secrets = await provider.fetch("dev");
    expect(secrets).toEqual({ DATABASE_URL: "mysql://db", JWT_SECRET: "s3cret" });
  });

  it("returns an empty record when the secret has no string body", async () => {
    const provider = SecretProvider.createNull({});
    const secrets = await provider.fetch("dev");
    expect(secrets).toEqual({});
  });

  it("throws when the vault is unreachable", async () => {
    const provider = SecretProvider.createNull({}, true);
    await expect(provider.fetch("dev")).rejects.toThrow("vault unreachable");
  });
});

describe("SecretProvider.inject", () => {
  it("sets each secret on process.env only when not already set", () => {
    process.env.INJECT_TEST_EXISTING = "preexisting";
    const provider = SecretProvider.createNull();
    provider.inject({ INJECT_TEST_KEY: "new-value", INJECT_TEST_EXISTING: "ignored" });
    expect(process.env.INJECT_TEST_KEY).toBe("new-value");
    expect(process.env.INJECT_TEST_EXISTING).toBe("preexisting");
    delete process.env.INJECT_TEST_KEY;
    delete process.env.INJECT_TEST_EXISTING;
  });
});
