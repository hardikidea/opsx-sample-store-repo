import { describe, it, expect } from "vitest";
import { RedisClient } from "../infrastructure/redis.js";

describe("RedisClient", () => {
  it("createNull returns a working client", async () => {
    const redis = RedisClient.createNull();
    const added = await redis.zadd("ratelimit:1.2.3.4", 1000, "member-1");
    expect(added).toBe(1);
    expect(await redis.zcard("ratelimit:1.2.3.4")).toBe(1);
  });

  it("zremrangebyscore removes entries older than the window", async () => {
    const redis = RedisClient.createNull();
    await redis.zadd("key", 1, "old");
    await redis.zadd("key", 1000, "new");
    const removed = await redis.zremrangebyscore("key", 0, 500);
    expect(removed).toBe(1);
    expect(await redis.zcard("key")).toBe(1);
  });

  it("zremrangebyscore on a missing key returns 0", async () => {
    const redis = RedisClient.createNull();
    expect(await redis.zremrangebyscore("missing", 0, 500)).toBe(0);
    expect(await redis.zcard("missing")).toBe(0);
  });

  it("zadd re-updating the same member does not duplicate it", async () => {
    const redis = RedisClient.createNull();
    await redis.zadd("key", 1, "m");
    await redis.zadd("key", 2, "m");
    expect(await redis.zcard("key")).toBe(1);
  });

  it("zcard boundary keeps entries with score greater than max", async () => {
    const redis = RedisClient.createNull();
    await redis.zadd("key", 10, "a");
    await redis.zadd("key", 20, "b");
    await redis.zremrangebyscore("key", 10, 15);
    // score 10 (in [10,15]) removed; score 20 (> max) kept
    expect(await redis.zcard("key")).toBe(1);
  });

  it("expire returns 1", async () => {
    const redis = RedisClient.createNull();
    expect(await redis.expire("key", 60)).toBe(1);
  });

  it("create accepts a client and delegates", async () => {
    const client = {
      zadd: async () => 7,
      zremrangebyscore: async () => 0,
      zcard: async () => 3,
      expire: async () => 1,
      eval: async () => 2,
    };
    const redis = RedisClient.create(client);
    expect(await redis.zadd("k", 1, "m")).toBe(7);
    expect(await redis.zcard("k")).toBe(3);
    expect(await redis.eval("script", ["k"])).toBe(2);
  });
});
