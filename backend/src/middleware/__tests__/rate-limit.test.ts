import { describe, it, expect, beforeEach } from "vitest";
import type { Request, Response } from "express";
import { rateLimit } from "../rate-limit.js";
import { RedisClient } from "../../infrastructure/redis.js";
import { AuditEmitter, type AuditEvent } from "../../audit/audit-emitter.js";

function fakeRes() {
  let statusCode = 200;
  let body: unknown = null;
  const headers: Record<string, string> = {};
  return {
    status(code: number) {
      statusCode = code;
      return this;
    },
    json(payload: unknown) {
      body = payload;
      return this;
    },
    setHeader(key: string, value: string) {
      headers[key] = String(value);
    },
    getHeader(key: string) {
      return headers[key];
    },
    get statusCode() {
      return statusCode;
    },
    get body() {
      return body;
    },
  } as unknown as Response;
}

function fakeNext() {
  const next = () => {
    next.called = true;
  };
  next.called = false;
  return next;
}

describe("rateLimit audit events", () => {
  let events: AuditEvent[];
  let auditEmitter: AuditEmitter;

  beforeEach(() => {
    events = [];
    auditEmitter = AuditEmitter.createNull({ events });
  });

  it("emits rate-limit.exceeded when a request is rejected with 429", async () => {
    const redis = RedisClient.createNull();
    const mw = rateLimit(redis, { limit: 1 }, undefined, auditEmitter);
    const ip = "1.2.3.4";
    const req = { path: "/x", headers: {}, ip } as unknown as Request;

    const res1 = fakeRes();
    const next1 = fakeNext();
    await mw(req, res1, next1);
    expect(res1.statusCode).toBe(200);
    expect(next1.called).toBe(true);

    const res2 = fakeRes();
    const next2 = fakeNext();
    await mw(req, res2, next2);
    expect(res2.statusCode).toBe(429);
    expect(next2.called).toBe(false);

    const emitted = events.find((e) => e.event === "rate-limit.exceeded");
    expect(emitted).toBeDefined();
    expect(emitted!.outcome).toBe("failure");
    expect(emitted!.resource).toBe("ip");
    expect(emitted!.resourceId).toBe(ip);
    expect(emitted!.actorId).toBeNull();
  });

  it("does not emit when a request is allowed", async () => {
    const redis = RedisClient.createNull();
    const mw = rateLimit(redis, { limit: 5 }, undefined, auditEmitter);
    const req = { path: "/x", headers: {}, ip: "1.2.3.4" } as unknown as Request;

    const res = fakeRes();
    const next = fakeNext();
    await mw(req, res, next);
    expect(res.statusCode).toBe(200);
    expect(next.called).toBe(true);
    expect(events).toHaveLength(0);
  });
});
