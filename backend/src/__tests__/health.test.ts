import { describe, it, expect, afterEach } from "vitest";
import { createServer } from "../app.js";
import { createServer as createHttpServer } from "http";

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
});
