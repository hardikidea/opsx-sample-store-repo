import { describe, it, expect, afterEach } from "vitest";
import { createServer } from "../app.js";
import { createServer as createHttpServer } from "http";
import { RedisClient } from "../infrastructure/redis.js";

describe("GET /health", () => {
  let server: ReturnType<typeof createHttpServer>;

  afterEach(() => {
    if (server) {
      server.close();
    }
  });

  it("returns status ok", async () => {
    const app = createServer();
    server = createHttpServer(app);
    await new Promise<void>((resolve) => server.listen(0, resolve));

    const address = server.address();
    const port = typeof address === "object" && address ? address.port : 0;

    const res = await fetch(`http://localhost:${port}/health`);
    const body = (await res.json()) as { status: string };

    expect(res.status).toBe(200);
    expect(body.status).toBe("ok");
  });

  it("GET /health/time returns current time and is unaffected by validation", async () => {
    const app = createServer();
    server = createHttpServer(app);
    await new Promise<void>((resolve) => server.listen(0, resolve));

    const address = server.address();
    const port = typeof address === "object" && address ? address.port : 0;

    const res = await fetch(`http://localhost:${port}/health/time`);
    const body = (await res.json()) as { now: string };

    expect(res.status).toBe(200);
    expect(body.now).toBeDefined();
    expect(new Date(body.now).toISOString()).toBe(body.now);
  });

  it("uses the injected redis client for rate limiting", async () => {
    let evalCalls = 0;
    const redis = RedisClient.create({
      zadd: async () => 1,
      zremrangebyscore: async () => 0,
      zcard: async () => 0,
      expire: async () => 1,
      eval: async () => {
        evalCalls += 1;
        return 1;
      },
      get: async () => null,
      set: async () => undefined,
      del: async () => 0,
    });
    const app = createServer(undefined, redis);
    server = createHttpServer(app);
    await new Promise<void>((resolve) => server.listen(0, resolve));

    const address = server.address();
    const port = typeof address === "object" && address ? address.port : 0;

    const res = await fetch(`http://localhost:${port}/api/x`);
    expect(res.status).toBe(404);
    expect(evalCalls).toBe(1);
  });
});
