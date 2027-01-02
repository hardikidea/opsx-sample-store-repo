import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { createLogMessage, createRedisClient } from "../index.js";
import { RedisClient } from "../infrastructure/redis.js";

describe("index startup", () => {
  it("creates the correct startup log message", () => {
    expect(createLogMessage(3000)).toBe("backend listening on http://localhost:3000");
    expect(createLogMessage(8080)).toBe("backend listening on http://localhost:8080");
  });
});

describe("createRedisClient", () => {
  let previousUrl: string | undefined;

  beforeEach(() => {
    previousUrl = process.env.REDIS_URL;
    delete process.env.REDIS_URL;
  });

  afterEach(() => {
    if (previousUrl === undefined) {
      delete process.env.REDIS_URL;
    } else {
      process.env.REDIS_URL = previousUrl;
    }
  });

  it("returns a null stub when REDIS_URL is unset", async () => {
    const redis = createRedisClient();
    expect(redis).toBeInstanceOf(RedisClient);
    expect(await redis.get("missing")).toBeNull();
  });

  it("wraps a redis client created from REDIS_URL when set", () => {
    process.env.REDIS_URL = "redis://localhost:6379";
    const redis = createRedisClient();
    expect(redis).toBeInstanceOf(RedisClient);
    const client = (redis as unknown as {
      _client: { zadd: (...args: unknown[]) => unknown };
    })._client;
    expect(typeof client.zadd).toBe("function");
  });
});
