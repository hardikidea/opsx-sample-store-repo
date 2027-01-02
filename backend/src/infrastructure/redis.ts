import type { RedisArgument, RedisClientType } from 'redis';
import { Logger } from './logger.js';

const log = Logger.create();

export interface RedisLike {
  zadd(key: string, score: number, member: string): Promise<number>;
  zremrangebyscore(key: string, min: number, max: number): Promise<number>;
  zcard(key: string): Promise<number>;
  expire(key: string, seconds: number): Promise<number>;
  eval(script: string, keys: string[], ...args: unknown[]): Promise<unknown>;
  get(key: string): Promise<string | null>;
  set(key: string, value: string, ttlSeconds?: number): Promise<void>;
  del(key: string): Promise<number>;
}

export class RedisClient {
  static create(client: RedisLike): RedisClient {
    return new RedisClient(client);
  }

  static createNull(): RedisClient {
    return new RedisClient(new StubbedRedis());
  }

  private constructor(private readonly _client: RedisLike) {}

  zadd(key: string, score: number, member: string): Promise<number> {
    return this._client.zadd(key, score, member);
  }

  zremrangebyscore(key: string, min: number, max: number): Promise<number> {
    return this._client.zremrangebyscore(key, min, max);
  }

  zcard(key: string): Promise<number> {
    return this._client.zcard(key);
  }

  expire(key: string, seconds: number): Promise<number> {
    return this._client.expire(key, seconds);
  }

  eval(script: string, keys: string[], ...args: unknown[]): Promise<unknown> {
    return this._client.eval(script, keys, ...args);
  }

  async get(key: string): Promise<string | null> {
    try {
      return await this._client.get(key);
    } catch (error) {
      log.warn('redis get failed, returning cache miss', error);
      return null;
    }
  }

  async set(key: string, value: string, ttlSeconds?: number): Promise<void> {
    try {
      await this._client.set(key, value, ttlSeconds);
    } catch (error) {
      log.warn('redis set failed, degrading to cache miss', error);
    }
  }

  async del(key: string): Promise<number> {
    try {
      return await this._client.del(key);
    } catch (error) {
      log.warn('redis del failed, treating key as absent', error);
      return 0;
    }
  }
}

/**
 * Thin adapter so the official `redis` package client satisfies `RedisLike`.
 * The redis client exposes camel-case methods (zAdd, zCard, …); the adapter
 * maps them to the snake-case `RedisLike` contract used by rate limiting.
 */
export class RedisAdapter implements RedisLike {
  constructor(private readonly _client: RedisClientType) {}

  async zadd(key: string, score: number, member: string): Promise<number> {
    return this._client.zAdd(key, [{ value: member, score }]);
  }

  async zremrangebyscore(key: string, min: number, max: number): Promise<number> {
    return this._client.zRemRangeByScore(key, min, max);
  }

  async zcard(key: string): Promise<number> {
    return this._client.zCard(key);
  }

  async expire(key: string, seconds: number): Promise<number> {
    return this._client.expire(key, seconds);
  }

  async eval(script: string, keys: string[], ...args: unknown[]): Promise<unknown> {
    return this._client.eval(script, { keys, arguments: args as unknown as RedisArgument[] });
  }

  async get(key: string): Promise<string | null> {
    return this._client.get(key);
  }

  async set(key: string, value: string, ttlSeconds?: number): Promise<void> {
    const options = ttlSeconds != null ? { EX: ttlSeconds } : undefined;
    await this._client.set(key, value, options);
  }

  async del(key: string): Promise<number> {
    return this._client.del(key);
  }
}

class StubbedRedis implements RedisLike {
  private readonly _zsets = new Map<string, Array<{ score: number; member: string }>>();
  private readonly _keys = new Map<string, { value: string; expiresAt: number | null }>();
  private _counter = 0;

  async zadd(key: string, score: number, member: string): Promise<number> {
    let set = this._zsets.get(key);
    if (!set) {
      set = [];
      this._zsets.set(key, set);
    }
    const existing = set.findIndex((entry) => entry.member === member);
    if (existing >= 0) {
      set.splice(existing, 1);
    }
    set.push({ score, member });
    return 1;
  }

  async zremrangebyscore(key: string, min: number, max: number): Promise<number> {
    const set = this._zsets.get(key);
    if (!set) {
      return 0;
    }
    const before = set.length;
    set.splice(0, set.length, ...set.filter((entry) => entry.score < min || entry.score > max));
    return before - set.length;
  }

  async zcard(key: string): Promise<number> {
    const set = this._zsets.get(key);
    return set ? set.length : 0;
  }

  async expire(_key: string, _seconds: number): Promise<number> {
    return 1;
  }

  async get(key: string): Promise<string | null> {
    const entry = this._keys.get(key);
    if (!entry) {
      return null;
    }
    if (entry.expiresAt !== null && entry.expiresAt <= Date.now()) {
      this._keys.delete(key);
      return null;
    }
    return entry.value;
  }

  async set(key: string, value: string, ttlSeconds?: number): Promise<void> {
    const expiresAt = ttlSeconds != null ? Date.now() + ttlSeconds * 1000 : null;
    this._keys.set(key, { value, expiresAt });
  }

  async del(key: string): Promise<number> {
    const existed = this._keys.has(key);
    this._keys.delete(key);
    return existed ? 1 : 0;
  }

  async eval(_script: string, keys: string[], ...args: unknown[]): Promise<unknown> {
    const [key] = keys as [string];
    const [windowStart, now, limit] = args as [number, number, number];
    const set = this._zsets.get(key) ?? [];

    // prune entries outside the sliding window
    const kept = set.filter((entry) => entry.score > windowStart && entry.score <= now);
    this._zsets.set(key, kept);

    const countBefore = kept.length;
    if (countBefore < limit) {
      // unique member so same-millisecond requests accumulate separately
      this._counter += 1;
      kept.push({ score: now, member: `${now}:${this._counter}` });
      this._zsets.set(key, kept);
      return kept.length; // count after adding (<= limit)
    }
    return limit + 1; // over limit, request rejected
  }
}
