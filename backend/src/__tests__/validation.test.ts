import { describe, it, expect } from "vitest";
import { z } from "zod";
import { validate } from "../validation/index.js";
import {
  registerSchema,
  loginSchema,
  userIdPermissionIdParamsSchema,
} from "../validation/schemas.js";

function fakeRes() {
  let statusCode = 200;
  let body: unknown = null;
  const res = {
    status(code: number) {
      statusCode = code;
      return res;
    },
    json(payload: unknown) {
      body = payload;
      return res;
    },
    get statusCode() {
      return statusCode;
    },
    get body() {
      return body;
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

function fakeReq(body = {}, query = {}, params = {}) {
  return { body, query, params } as any;
}

describe("validate middleware", () => {
  it("responds 400 with validation details for an invalid body and does not call next", () => {
    const schema = z.object({
      body: z.object({
        email: z.string().email(),
        password: z.string().min(8),
      }),
    });
    const mw = validate(schema);
    const req = fakeReq({ email: "not-an-email", password: "short" });
    const res = fakeRes();
    const next = fakeNext();
    mw(req, res, next);
    expect(next.called).toBe(false);
    expect(res.statusCode).toBe(400);
    expect(res.body).toEqual({
      error: "validation failed",
      details: [
        { path: ["email"], message: "Invalid email address" },
        { path: ["password"], message: expect.any(String) },
      ],
    });
  });

  it("responds 400 for an invalid query parameter", () => {
    const schema = z.object({
      query: z.object({ limit: z.number() }),
    });
    const mw = validate(schema);
    const req = fakeReq({}, { limit: "abc" });
    const res = fakeRes();
    const next = fakeNext();
    mw(req, res, next);
    expect(next.called).toBe(false);
    expect(res.statusCode).toBe(400);
    expect(res.body).toEqual({
      error: "validation failed",
      details: [{ path: ["limit"], message: "Invalid input: expected number, received string" }],
    });
  });

  it("responds 400 for invalid route params", () => {
    const schema = z.object({
      params: z.object({ id: z.string().uuid() }),
    });
    const mw = validate(schema);
    const req = fakeReq({}, {}, { id: "not-a-uuid" });
    const res = fakeRes();
    const next = fakeNext();
    mw(req, res, next);
    expect(next.called).toBe(false);
    expect(res.statusCode).toBe(400);
    expect(res.body).toEqual({
      error: "validation failed",
      details: [{ path: ["id"], message: "Invalid UUID" }],
    });
  });

  it("calls next and leaves the request untouched for valid input", () => {
    const schema = z.object({
      body: z.object({ email: z.string().email() }),
    });
    const mw = validate(schema);
    const req = fakeReq(
      { email: "alice@example.com" },
      { limit: "10" },
      { id: "550e8400-e29b-41d4-a716-446655440000" }
    );
    const res = fakeRes();
    const next = fakeNext();
    mw(req, res, next);
    expect(next.called).toBe(true);
    expect(res.statusCode).toBe(200);
    expect(res.body).toBeNull();
  });

  it("reports failures from every validated target", () => {
    const schema = z.object({
      body: z.object({ email: z.string().email() }),
      query: z.object({ limit: z.number() }),
    });
    const mw = validate(schema);
    const req = fakeReq({ email: "bad" }, { limit: "nope" });
    const res = fakeRes();
    const next = fakeNext();
    mw(req, res, next);
    expect(next.called).toBe(false);
    expect(res.statusCode).toBe(400);
    expect(res.body.details).toEqual([
      { path: ["email"], message: expect.any(String) },
      { path: ["limit"], message: expect.any(String) },
    ]);
  });

  it("rejects a short password via registerSchema", () => {
    const mw = validate(registerSchema);
    const req = fakeReq({ email: "alice@example.com", password: "short" });
    const res = fakeRes();
    const next = fakeNext();
    mw(req, res, next);
    expect(next.called).toBe(false);
    expect(res.statusCode).toBe(400);
    const pwDetails = (res.body as { details: { path: string[]; message: string }[] }).details;
    expect(pwDetails.some((d) => d.path.join(".") === "password")).toBe(true);
  });

  it("accepts a valid registration via registerSchema", () => {
    const mw = validate(registerSchema);
    const req = fakeReq({ email: "alice@example.com", password: "password123" });
    const res = fakeRes();
    const next = fakeNext();
    mw(req, res, next);
    expect(next.called).toBe(true);
    expect(res.statusCode).toBe(200);
  });

  it("rejects an invalid email via loginSchema", () => {
    const mw = validate(loginSchema);
    const req = fakeReq({ email: "not-an-email", password: "password123" });
    const res = fakeRes();
    const next = fakeNext();
    mw(req, res, next);
    expect(next.called).toBe(false);
    expect(res.statusCode).toBe(400);
    const emailDetails = (res.body as { details: { path: string[]; message: string }[] }).details;
    expect(emailDetails.some((d) => d.path.join(".") === "email")).toBe(true);
  });

  it("accepts a valid login via loginSchema", () => {
    const mw = validate(loginSchema);
    const req = fakeReq({ email: "alice@example.com", password: "password123" });
    const res = fakeRes();
    const next = fakeNext();
    mw(req, res, next);
    expect(next.called).toBe(true);
    expect(res.statusCode).toBe(200);
  });

  it("rejects invalid userId/permissionId params via userIdPermissionIdParamsSchema", () => {
    const mw = validate(userIdPermissionIdParamsSchema);
    const req = fakeReq({}, {}, { userId: "not-a-uuid", permissionId: "also-not" });
    const res = fakeRes();
    const next = fakeNext();
    mw(req, res, next);
    expect(next.called).toBe(false);
    expect(res.statusCode).toBe(400);
    expect(res.body.error).toBe("validation failed");
  });

  it("accepts valid userId/permissionId params via userIdPermissionIdParamsSchema", () => {
    const mw = validate(userIdPermissionIdParamsSchema);
    const req = fakeReq(
      {},
      {},
      { userId: "550e8400-e29b-41d4-a716-446655440000", permissionId: "550e8400-e29b-41d4-a716-446655440001" }
    );
    const res = fakeRes();
    const next = fakeNext();
    mw(req, res, next);
    expect(next.called).toBe(true);
    expect(res.statusCode).toBe(200);
  });
});
