import { describe, it, expect, beforeEach, vi } from "vitest";
import { rateLimit } from "../middleware/rate-limit.js";
import { RedisClient } from "../infrastructure/redis.js";
import type { RedisLike } from "../infrastructure/redis.js";
import { Logger } from "../infrastructure/logger.js";

function fakeRes() {
  let statusCode = 200;
  const headers: Record<string, string> = {};
  let body: any = null;
  const res = {
    status(code: number) {
      statusCode = code;
      return res;
    },
    setHeader(name: string, value: string) {
      headers[name] = String(value);
      return res;
    },
    json(payload: any) {
      body = payload;
      return res;
    },
    get statusCode() {
      return statusCode;
    },
    get body() {
      return body;
    },
    get headers() {
      return headers;
    },
  } as any;
  return res;
}

function fakeNext() {
  const next = () => {
    next.called = true;
  };
  next.called = false;
  return next;
}

function fakeReq(path: string, ip = "127.0.0.1", headers: Record<string, string> = {}) {
  const req: any = { path, ip, headers };
  return req;
}

describe("rate limit middleware", () => {
  beforeEach(() => {
    // no shared state; each test builds its own RedisClient
  });

  it("allows requests under the limit", async () => {
    const redis = RedisClient.createNull();
    const mw = rateLimit(redis, { limit: 3, windowMs: 60000 });
    const req = fakeReq("/api");
    const res = fakeRes();
    const next = fakeNext();
    await mw(req, res, next);
    expect(next.called).toBe(true);
    expect(res.statusCode).toBe(200);
  });

  it("returns 429 when the limit is exceeded", async () => {
    const redis = RedisClient.createNull();
    const mw = rateLimit(redis, { limit: 2, windowMs: 60000 });

    const res1 = fakeRes();
    const next1 = fakeNext();
    await mw(fakeReq("/api"), res1, next1);
    expect(next1.called).toBe(true);

    const res2 = fakeRes();
    const next2 = fakeNext();
    await mw(fakeReq("/api"), res2, next2);
    expect(next2.called).toBe(true);

    const res3 = fakeRes();
    const next3 = fakeNext();
    await mw(fakeReq("/api"), res3, next3);
    expect(next3.called).toBe(false);
    expect(res3.statusCode).toBe(429);
    expect(res3.body.error).toBe("too many requests");
    expect(res3.headers["Retry-After"]).toBeDefined();
    expect(Number(res3.headers["Retry-After"])).toBeGreaterThan(0);
  });

  it("sets X-RateLimit headers on allowed requests", async () => {
    const redis = RedisClient.createNull();
    const mw = rateLimit(redis, { limit: 5, windowMs: 60000 });
    const res = fakeRes();
    const next = fakeNext();
    await mw(fakeReq("/api"), res, next);

    expect(res.headers["X-RateLimit-Limit"]).toBe("5");
    expect(Number(res.headers["X-RateLimit-Remaining"])).toBe(4);
    expect(res.headers["X-RateLimit-Reset"]).toBeDefined();
  });

  it("tracks separate windows per IP", async () => {
    const redis = RedisClient.createNull();
    const mw = rateLimit(redis, { limit: 1, windowMs: 60000 });

    await mw(fakeReq("/api", "1.1.1.1"), fakeRes(), fakeNext());
    const resB = fakeRes();
    const nextB = fakeNext();
    await mw(fakeReq("/api", "2.2.2.2"), resB, nextB);
    expect(nextB.called).toBe(true);
    expect(resB.statusCode).toBe(200);
  });

  it("exempts / from rate limiting", async () => {
    const redis = RedisClient.createNull();
    const mw = rateLimit(redis, { limit: 0, windowMs: 60000 });
    const res = fakeRes();
    const next = fakeNext();
    await mw(fakeReq("/"), res, next);
    expect(next.called).toBe(true);
    expect(res.statusCode).toBe(200);
  });

  it("exempts /health from rate limiting", async () => {
    const redis = RedisClient.createNull();
    const mw = rateLimit(redis, { limit: 0, windowMs: 60000 });
    const res = fakeRes();
    const next = fakeNext();
    await mw(fakeReq("/health"), res, next);
    expect(next.called).toBe(true);
    expect(res.statusCode).toBe(200);
  });

  it("fails open when Redis throws", async () => {
    const blowing: RedisLike = {
      zadd: async () => 1,
      zremrangebyscore: async () => 0,
      zcard: async () => 0,
      expire: async () => 1,
      eval: async () => {
        throw new Error("redis down");
      },
      get: async () => null,
      set: async () => undefined,
      del: async () => 0,
    };
    const redis = RedisClient.create(blowing);
    const mw = rateLimit(redis, { limit: 1, windowMs: 60000 });
    const req = fakeReq("/api");
    const res = fakeRes();
    const next = fakeNext();
    await mw(req, res, next);
    expect(next.called).toBe(true);
    expect(res.statusCode).toBe(200);
  });

  it("logs redis error via logger.error instead of console.error on fail open", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const blowing: RedisLike = {
        zadd: async () => 1,
        zremrangebyscore: async () => 0,
        zcard: async () => 0,
        expire: async () => 1,
        eval: async () => {
          throw new Error("redis down");
        },
        get: async () => null,
        set: async () => undefined,
        del: async () => 0,
      };
      const redis = RedisClient.create(blowing);
      const logger = Logger.createNull();
      const mw = rateLimit(redis, { limit: 1, windowMs: 60000 }, logger);
      const req = fakeReq("/api");
      const res = fakeRes();
      const next = fakeNext();
      await mw(req, res, next);
      expect(next.called).toBe(true);
      expect(res.statusCode).toBe(200);
      expect(errorSpy).not.toHaveBeenCalled();
    } finally {
      errorSpy.mockRestore();
    }
  });

  it("uses x-forwarded-for first entry when present", async () => {
    const redis = RedisClient.createNull();
    const mw = rateLimit(redis, { limit: 1, windowMs: 60000 });

    await mw(fakeReq("/api", "10.0.0.1", { "x-forwarded-for": "1.2.3.4, 5.6.7.8" }), fakeRes(), fakeNext());
    const resB = fakeRes();
    const nextB = fakeNext();
    await mw(fakeReq("/api", "10.0.0.1", { "x-forwarded-for": "1.2.3.4, 5.6.7.8" }), resB, nextB);
    expect(nextB.called).toBe(false);
    expect(resB.statusCode).toBe(429);
  });

  it("falls back to req.ip when x-forwarded-for is empty or whitespace", async () => {
    const redis = RedisClient.createNull();
    const mw = rateLimit(redis, { limit: 1, windowMs: 60000 });

    await mw(fakeReq("/api", "1.1.1.1", { "x-forwarded-for": "" }), fakeRes(), fakeNext());
    const resB = fakeRes();
    const nextB = fakeNext();
    await mw(fakeReq("/api", "1.1.1.1", { "x-forwarded-for": "   " }), resB, nextB);
    expect(nextB.called).toBe(false);
    expect(resB.statusCode).toBe(429);
  });

  it("passes a non-empty Lua script to redis.eval", async () => {
    let capturedScript: string | null = null;
    const redis = RedisClient.create({
      zadd: async () => 1,
      zremrangebyscore: async () => 0,
      zcard: async () => 0,
      expire: async () => 1,
      eval: async (script: string) => {
        capturedScript = script;
        return 1;
      },
      get: async () => null,
      set: async () => undefined,
      del: async () => 0,
    });
    const mw = rateLimit(redis, { limit: 5, windowMs: 60000 });
    await mw(fakeReq("/api"), fakeRes(), fakeNext());
    expect(capturedScript).not.toBeNull();
    expect(capturedScript!.length).toBeGreaterThan(0);
    expect(capturedScript!).toContain("ZREMRANGEBYSCORE");
    expect(capturedScript!).toContain("ZADD");
    expect(capturedScript!).toContain("EXPIRE");
  });

  it("does not set Retry-After on an allowed request", async () => {
    const redis = RedisClient.createNull();
    const mw = rateLimit(redis, { limit: 5, windowMs: 60000 });
    const res = fakeRes();
    const next = fakeNext();
    await mw(fakeReq("/api"), res, next);
    expect(next.called).toBe(true);
    expect(res.statusCode).toBe(200);
    expect(res.headers["Retry-After"]).toBeUndefined();
  });

  it("computes reset as now + windowMs", async () => {
    const now = 1_700_000_000_000;
    const nowSpy = vi.spyOn(Date, "now").mockReturnValue(now);
    try {
      const redis = RedisClient.createNull();
      const mw = rateLimit(redis, { limit: 5, windowMs: 60000 });
      const res = fakeRes();
      const next = fakeNext();
      await mw(fakeReq("/api"), res, next);
      expect(res.headers["X-RateLimit-Reset"]).toBe(String(now + 60000));
    } finally {
      nowSpy.mockRestore();
    }
  });

  it("counts same-millisecond requests as separate entries up to the limit", async () => {
    const now = 1_700_000_000_000;
    const nowSpy = vi.spyOn(Date, "now").mockReturnValue(now);
    try {
      const redis = RedisClient.createNull();
      const mw = rateLimit(redis, { limit: 3, windowMs: 60000 });

      const results = [];
      for (let i = 0; i < 5; i++) {
        const res = fakeRes();
        const next = fakeNext();
        await mw(fakeReq("/api"), res, next);
        results.push({ status: res.statusCode, called: next.called });
      }

      expect(results.filter((r) => r.called)).toHaveLength(3);
      expect(results.filter((r) => !r.called)).toHaveLength(2);
      expect(results[3]?.status).toBe(429);
      expect(results[4]?.status).toBe(429);
    } finally {
      nowSpy.mockRestore();
    }
  });
});
