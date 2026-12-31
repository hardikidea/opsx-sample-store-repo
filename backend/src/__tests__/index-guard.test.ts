import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";

describe("index.ts HTTPS guard wiring", () => {
  let originalNodeEnv: string | undefined;
  let originalForceHttps: string | undefined;
  let originalPort: string | undefined;

  beforeEach(() => {
    vi.resetModules();
    originalNodeEnv = process.env.NODE_ENV;
    originalForceHttps = process.env.FORCE_HTTPS;
    originalPort = process.env.PORT;
    delete process.env.FORCE_HTTPS;
  });

  afterEach(() => {
    if (originalNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = originalNodeEnv;
    if (originalForceHttps === undefined) delete process.env.FORCE_HTTPS;
    else process.env.FORCE_HTTPS = originalForceHttps;
    if (originalPort === undefined) delete process.env.PORT;
    else process.env.PORT = originalPort;
  });

  it("throws on import when production without FORCE_HTTPS", async () => {
    process.env.NODE_ENV = "production";
    delete process.env.FORCE_HTTPS;
    // index.ts calls ensureProductionHttps() at module load before listen()
    await expect(import("../index.ts")).rejects.toThrow(/FORCE_HTTPS/);
  });

  it("does not throw on import when production with FORCE_HTTPS=true", async () => {
    process.env.NODE_ENV = "production";
    process.env.FORCE_HTTPS = "true";
    process.env.PORT = "19999";
    const mod = await import("../index.ts");
    expect(mod.default).toBeDefined();
  });
});
