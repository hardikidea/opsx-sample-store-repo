import { describe, it, expect } from "vitest";
import { HttpsGuard } from "../https-guard.js";

describe("HTTPS production guard", () => {
  it("throws when NODE_ENV=production and FORCE_HTTPS is not set", () => {
    const guard = HttpsGuard.createNull("production", undefined);
    expect(() => guard.ensure()).toThrow(/FORCE_HTTPS/);
  });

  it("throws when NODE_ENV=production and FORCE_HTTPS is empty string", () => {
    const guard = HttpsGuard.createNull("production", "");
    expect(() => guard.ensure()).toThrow(/FORCE_HTTPS/);
  });

  it("throws when NODE_ENV=production and FORCE_HTTPS is 'false'", () => {
    const guard = HttpsGuard.createNull("production", "false");
    expect(() => guard.ensure()).toThrow(/FORCE_HTTPS/);
  });

  it("throws when NODE_ENV=production and FORCE_HTTPS is '0'", () => {
    const guard = HttpsGuard.createNull("production", "0");
    expect(() => guard.ensure()).toThrow(/FORCE_HTTPS/);
  });

  it("does not throw when FORCE_HTTPS is 'true' in production", () => {
    const guard = HttpsGuard.createNull("production", "true");
    expect(() => guard.ensure()).not.toThrow();
  });

  it("does not throw when NODE_ENV is unset", () => {
    const guard = HttpsGuard.createNull(undefined, undefined);
    expect(() => guard.ensure()).not.toThrow();
  });

  it("does not throw in non-production without FORCE_HTTPS", () => {
    const guard = HttpsGuard.createNull("development", undefined);
    expect(() => guard.ensure()).not.toThrow();
  });
});
