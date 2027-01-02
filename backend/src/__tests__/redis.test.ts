import { describe, it, expect } from 'vitest';
import { RedisClient } from '../infrastructure/redis.js';

describe('RedisClient', () => {
  it('createNull returns a working client', async () => {
    const redis = RedisClient.createNull();
    const added = await redis.zadd('ratelimit:1.2.3.4', 1000, 'member-1');
    expect(added).toBe(1);
    expect(await redis.zcard('ratelimit:1.2.3.4')).toBe(1);
  });

  it('zremrangebyscore removes entries older than the window', async () => {
    const redis = RedisClient.createNull();
    await redis.zadd('key', 1, 'old');
    await redis.zadd('key', 1000, 'new');
    const removed = await redis.zremrangebyscore('key', 0, 500);
    expect(removed).toBe(1);
    expect(await redis.zcard('key')).toBe(1);
  });

  it('zremrangebyscore on a missing key returns 0', async () => {
    const redis = RedisClient.createNull();
    expect(await redis.zremrangebyscore('missing', 0, 500)).toBe(0);
    expect(await redis.zcard('missing')).toBe(0);
  });

  it('zadd re-updating the same member does not duplicate it', async () => {
    const redis = RedisClient.createNull();
    await redis.zadd('key', 1, 'm');
    await redis.zadd('key', 2, 'm');
    expect(await redis.zcard('key')).toBe(1);
  });

  it('zcard boundary keeps entries with score greater than max', async () => {
    const redis = RedisClient.createNull();
    await redis.zadd('key', 10, 'a');
    await redis.zadd('key', 20, 'b');
    await redis.zremrangebyscore('key', 10, 15);
    // score 10 (in [10,15]) removed; score 20 (> max) kept
    expect(await redis.zcard('key')).toBe(1);
  });

  it('expire returns 1', async () => {
    const redis = RedisClient.createNull();
    expect(await redis.expire('key', 60)).toBe(1);
  });

  it('get returns null for a missing key', async () => {
    const redis = RedisClient.createNull();
    expect(await redis.get('missing')).toBeNull();
  });

  it('set then get returns the stored value', async () => {
    const redis = RedisClient.createNull();
    await redis.set('k', 'v');
    expect(await redis.get('k')).toBe('v');
  });

  it('set with ttlSeconds expires after the TTL elapses', async () => {
    const redis = RedisClient.createNull();
    await redis.set('k', 'v', 0.01);
    expect(await redis.get('k')).toBe('v');
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(await redis.get('k')).toBeNull();
  });

  it('del removes a key and returns 1', async () => {
    const redis = RedisClient.createNull();
    await redis.set('k', 'v');
    expect(await redis.del('k')).toBe(1);
    expect(await redis.get('k')).toBeNull();
  });

  it('del on a missing key returns 0', async () => {
    const redis = RedisClient.createNull();
    expect(await redis.del('missing')).toBe(0);
  });

  it('get returns null when the wrapped client throws (fail-open)', async () => {
    const blowing = {
      zadd: async () => 0,
      zremrangebyscore: async () => 0,
      zcard: async () => 0,
      expire: async () => 0,
      eval: async () => null,
      get: async () => {
        throw new Error('redis down');
      },
      set: async () => undefined,
      del: async () => 0,
    };
    const redis = RedisClient.create(blowing);
    expect(await redis.get('k')).toBeNull();
  });

  it('set resolves when the wrapped client throws (fail-open)', async () => {
    const blowing = {
      zadd: async () => 0,
      zremrangebyscore: async () => 0,
      zcard: async () => 0,
      expire: async () => 0,
      eval: async () => null,
      get: async () => null,
      set: async () => {
        throw new Error('redis down');
      },
      del: async () => 0,
    };
    const redis = RedisClient.create(blowing);
    await expect(redis.set('k', 'v')).resolves.toBeUndefined();
  });

  it('del returns 0 when the wrapped client throws (fail-open)', async () => {
    const blowing = {
      zadd: async () => 0,
      zremrangebyscore: async () => 0,
      zcard: async () => 0,
      expire: async () => 0,
      eval: async () => null,
      get: async () => null,
      set: async () => undefined,
      del: async () => {
        throw new Error('redis down');
      },
    };
    const redis = RedisClient.create(blowing);
    expect(await redis.del('k')).toBe(0);
  });

  it('create accepts a client and delegates', async () => {
    const client = {
      zadd: async () => 7,
      zremrangebyscore: async () => 0,
      zcard: async () => 3,
      expire: async () => 1,
      eval: async () => 2,
      get: async () => null,
      set: async () => undefined,
      del: async () => 0,
    };
    const redis = RedisClient.create(client);
    expect(await redis.zadd('k', 1, 'm')).toBe(7);
    expect(await redis.zcard('k')).toBe(3);
    expect(await redis.eval('script', ['k'])).toBe(2);
  });

  it('create delegates get to the wrapped client', async () => {
    const client = {
      zadd: async () => 0,
      zremrangebyscore: async () => 0,
      zcard: async () => 0,
      expire: async () => 0,
      eval: async () => null,
      get: async () => 'cached-value',
      set: async () => undefined,
      del: async () => 0,
    };
    const redis = RedisClient.create(client);
    expect(await redis.get('k')).toBe('cached-value');
  });

  it('create delegates set to the wrapped client', async () => {
    let stored: string | null = null;
    const client = {
      zadd: async () => 0,
      zremrangebyscore: async () => 0,
      zcard: async () => 0,
      expire: async () => 0,
      eval: async () => null,
      get: async () => null,
      set: async (_key: string, value: string) => {
        stored = value;
      },
      del: async () => 0,
    };
    const redis = RedisClient.create(client);
    await redis.set('k', 'v');
    expect(stored).toBe('v');
  });

  it('create delegates del to the wrapped client', async () => {
    const client = {
      zadd: async () => 0,
      zremrangebyscore: async () => 0,
      zcard: async () => 0,
      expire: async () => 0,
      eval: async () => null,
      get: async () => null,
      set: async () => undefined,
      del: async () => 3,
    };
    const redis = RedisClient.create(client);
    expect(await redis.del('k')).toBe(3);
  });
});
