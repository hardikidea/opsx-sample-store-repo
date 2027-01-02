import { NextFunction, Request, Response } from "express";
import { RedisClient } from "../infrastructure/redis.js";
import { Logger } from "../infrastructure/logger.js";
import { AuditEmitter, createAuditEmitter } from "../audit/audit-emitter.js";

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  reset: number;
  retryAfter?: number;
}

export interface RateLimitOptions {
  limit?: number;
  windowMs?: number;
}

const DEFAULT_LIMIT = 100;
const DEFAULT_WINDOW_MS = 60000;

const LUA_SCRIPT = `
local key = KEYS[1]
local windowStart = tonumber(ARGV[1])
local now = tonumber(ARGV[2])
local limit = tonumber(ARGV[3])
redis.call('ZREMRANGEBYSCORE', key, 0, windowStart)
local count = redis.call('ZCARD', key)
if count < limit then
  redis.call('ZADD', key, now, tostring(now))
  redis.call('EXPIRE', key, math.ceil((now - windowStart) / 1000) + 60)
  return count + 1
end
return limit + 1
`;

export class RateLimiter {
  constructor(
    private readonly redis: RedisClient,
    readonly limit: number,
    private readonly windowMs: number,
  ) {}

  async check(ip: string): Promise<RateLimitResult> {
    const key = `ratelimit:${ip}`;
    const now = Date.now();
    const windowStart = now - this.windowMs;
    const reset = now + this.windowMs;

    const count = Number(await this.redis.eval(LUA_SCRIPT, [key], windowStart, now, this.limit));
    const allowed = count <= this.limit;
    const remaining = Math.max(this.limit - count, 0);

    return {
      allowed,
      remaining,
      reset,
      ...(allowed ? {} : { retryAfter: Math.ceil((reset - now) / 1000) }),
    };
  }
}

export function rateLimit(
  redisClient: RedisClient,
  options?: RateLimitOptions,
  logger?: Logger,
  auditEmitter: AuditEmitter = createAuditEmitter()
) {
  const limiter = new RateLimiter(
    redisClient,
    options?.limit ?? DEFAULT_LIMIT,
    options?.windowMs ?? DEFAULT_WINDOW_MS,
  );
  const log = logger ?? Logger.create();

  return async (_req: Request, res: Response, next: NextFunction) => {
    if (_req.path === "/" || _req.path === "/health") {
      return next();
    }

    const ip = extractIp(_req);

    let result: RateLimitResult;
    try {
      result = await limiter.check(ip);
    } catch (error) {
      // fail open: never let Redis take down the service
      log.error("rate limiter redis error:", error);
      return next();
    }

    res.setHeader("X-RateLimit-Limit", String(limiter.limit));
    res.setHeader("X-RateLimit-Remaining", String(result.remaining));
    res.setHeader("X-RateLimit-Reset", String(result.reset));

    if (!result.allowed) {
      if (result.retryAfter) {
        res.setHeader("Retry-After", String(result.retryAfter));
      }
      res.status(429).json({ error: "too many requests" });
      auditEmitter.emit({
        event: "rate-limit.exceeded",
        actorId: null,
        actorEmail: null,
        action: "rate-limit-exceeded",
        resource: "ip",
        resourceId: ip,
        outcome: "failure",
        metadata: { limit: limiter.limit, remaining: 0 },
        timestamp: new Date().toISOString(),
      });
      return;
    }

    next();
  };
}

function extractIp(req: Request): string {
  const forwarded = req.headers["x-forwarded-for"];
  if (forwarded) {
    const parts = Array.isArray(forwarded) ? forwarded : forwarded.split(",");
    const first = parts[0]?.trim();
    if (first) {
      return first;
    }
  }
  return req.ip ?? "unknown";
}
