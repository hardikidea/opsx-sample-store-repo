import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { ensureProductionHttps } from "../https-guard.js";

describe("HTTPS production guard", () => {
  let originalNodeEnv: string | undefined;
  let originalForceHttps: string | undefined;

  beforeEach(() => {
    originalNodeEnv = process.env.NODE_ENV;
    originalForceHttps = process.env.FORCE_HTTPS;
    delete process.env.FORCE_HTTPS;
  });

  afterEach(() => {
    if (originalNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = originalNodeEnv;
    if (originalForceHttps === undefined) delete process.env.FORCE_HTTPS;
    else process.env.FORCE_HTTPS = originalForceHttps;
  });

  it("throws when NODE_ENV=production and FORCE_HTTPS is not set", () => {
    process.env.NODE_ENV = "production";
    expect(() => ensureProductionHttps()).toThrow(/FORCE_HTTPS/);
  });

  it("throws when NODE_ENV=production and FORCE_HTTPS is empty string", () => {
    process.env.NODE_ENV = "production";
    process.env.FORCE_HTTPS = "";
    expect(() => ensureProductionHttps()).toThrow(/FORCE_HTTPS/);
  });

  it("throws when NODE_ENV=production and FORCE_HTTPS is 'false'", () => {
    process.env.NODE_ENV = "production";
    process.env.FORCE_HTTPS = "false";
    expect(() => ensureProductionHttps()).toThrow(/FORCE_HTTPS/);
  });

  it("throws when NODE_ENV=production and FORCE_HTTPS is '0'", () => {
    process.env.NODE_ENV = "production";
    process.env.FORCE_HTTPS = "0";
    expect(() => ensureProductionHttps()).toThrow(/FORCE_HTTPS/);
  });

  it("does not throw when FORCE_HTTPS is 'true' in production", () => {
    process.env.NODE_ENV = "production";
    process.env.FORCE_HTTPS = "true";
    expect(() => ensureProductionHttps()).not.toThrow();
  });

  it("does not throw when NODE_ENV is unset", () => {
    delete process.env.NODE_ENV;
    delete process.env.FORCE_HTTPS;
    expect(() => ensureProductionHttps()).not.toThrow();
  });

  it("does not throw in non-production without FORCE_HTTPS", () => {
    process.env.NODE_ENV = "development";
    delete process.env.FORCE_HTTPS;
    expect(() => ensureProductionHttps()).not.toThrow();
  });
});
