import { describe, it, expect, afterEach } from "vitest";
import request from "supertest";
import { buildAuthApp } from "./test-app.js";

describe("Public routes (supertest integration)", () => {
  afterEach(() => {
    // No server to close: supertest binds to the express app directly.
  });

  it("GET / returns 200 { name, service }", async () => {
    const { app } = buildAuthApp();

    const res = await request(app).get("/");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      name: "opsx-sample-store-repo",
      service: "backend",
    });
  });

  it("GET /health returns 200 { status: 'ok' }", async () => {
    const { app } = buildAuthApp();

    const res = await request(app).get("/health");

    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
  });

  it("GET /health/time returns 200 { now } with a valid ISO timestamp", async () => {
    const { app } = buildAuthApp();

    const res = await request(app).get("/health/time");

    expect(res.status).toBe(200);
    expect(res.body.now).toBeDefined();
    expect(new Date(res.body.now).toISOString()).toBe(res.body.now);
  });

  it("GET /health/time is unaffected by validation middleware", async () => {
    const { app } = buildAuthApp();

    const res = await request(app).get("/health/time");

    expect(res.status).toBe(200);
    expect(typeof res.body.now).toBe("string");
  });
});
