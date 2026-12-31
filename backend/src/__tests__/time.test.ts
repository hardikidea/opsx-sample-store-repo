import { describe, it, expect, afterEach } from "vitest";
import express from "express";
import { makeTimeHandler } from "../routes/health.js";
import { Clock } from "../infrastructure/clock.js";
import { createServer as createHttpServer } from "http";

describe("GET /time", () => {
  let server: ReturnType<typeof createHttpServer>;

  afterEach(() => {
    if (server) {
      server.close();
    }
  });

  it("returns a deterministic time when using a Nullable clock", async () => {
    const clock = Clock.createNull("2024-06-15T12:30:00Z");
    const handler = makeTimeHandler(clock);

    const app = express();
    app.get("/time", handler);

    server = createHttpServer(app);
    await new Promise<void>((resolve) => server.listen(0, resolve));

    const address = server.address();
    const port = typeof address === "object" && address ? address.port : 0;

    const res = await fetch(`http://localhost:${port}/time`);
    const body = (await res.json()) as { now: string };

    expect(res.status).toBe(200);
    expect(body.now).toBe("2024-06-15T12:30:00.000Z");
  });

  it("returns real time when using the production clock", async () => {
    const clock = Clock.create();
    const handler = makeTimeHandler(clock);

    const app = express();
    app.get("/time", handler);

    server = createHttpServer(app);
    await new Promise<void>((resolve) => server.listen(0, resolve));

    const address = server.address();
    const port = typeof address === "object" && address ? address.port : 0;

    const res = await fetch(`http://localhost:${port}/time`);
    const body = (await res.json()) as { now: string };

    expect(res.status).toBe(200);
    expect(new Date(body.now).getTime()).toBeGreaterThan(0);
  });
});
