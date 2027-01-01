export interface RedisLike {
  zadd(key: string, score: number, member: string): Promise<number>;
  zremrangebyscore(key: string, min: number, max: number): Promise<number>;
  zcard(key: string): Promise<number>;
  expire(key: string, seconds: number): Promise<number>;
  eval(script: string, keys: string[], ...args: unknown[]): Promise<unknown>;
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
}

class StubbedRedis implements RedisLike {
  private readonly _zsets = new Map<string, Array<{ score: number; member: string }>>();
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
    set.splice(
      0,
      set.length,
      ...set.filter((entry) => entry.score < min || entry.score > max)
    );
    return before - set.length;
  }

  async zcard(key: string): Promise<number> {
    const set = this._zsets.get(key);
    return set ? set.length : 0;
  }

  async expire(_key: string, _seconds: number): Promise<number> {
    return 1;
  }

  async eval(
    _script: string,
    keys: string[],
    ...args: unknown[]
  ): Promise<unknown> {
    const [key] = keys as [string];
    const [windowStart, now, limit] = args as [number, number, number];
    const set = this._zsets.get(key) ?? [];

    // prune entries outside the sliding window
    const kept = set.filter(
      (entry) => entry.score > windowStart && entry.score <= now
    );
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
