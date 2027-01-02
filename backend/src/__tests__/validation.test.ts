import { describe, it, expect } from "vitest";
import { z } from "zod";
import { validate } from "../validation/index.js";
import { ValidationError } from "../errors/app-error.js";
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
  let err: unknown = null;
  const next = (e?: unknown) => {
    if (e !== undefined) {
      err = e;
    }
    next.called = true;
  };
  next.called = false;
  next.error = () => err;
  return next;
}

function fakeReq(body = {}, query = {}, params = {}) {
  return { body, query, params } as any;
}

describe("validate middleware", () => {
  it("throws ValidationError for an invalid body and does not respond directly", () => {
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
    expect(next.called).toBe(true);
    expect(res.statusCode).toBe(200); // middleware does not respond directly
    expect(res.body).toBeNull();
    const err = next.error();
    expect(err).toBeInstanceOf(ValidationError);
    expect((err as ValidationError).statusCode).toBe(400);
    expect((err as ValidationError).code).toBe("VALIDATION_ERROR");
    const details = (err as ValidationError).details;
    expect(details).toEqual([
      { path: ["email"], message: "Invalid email address" },
      { path: ["password"], message: expect.any(String) },
    ]);
  });

  it("throws ValidationError for an invalid query parameter", () => {
    const schema = z.object({
      query: z.object({ limit: z.number() }),
    });
    const mw = validate(schema);
    const req = fakeReq({}, { limit: "abc" });
    const res = fakeRes();
    const next = fakeNext();
    mw(req, res, next);
    expect(next.called).toBe(true);
    expect(res.statusCode).toBe(200);
    expect(res.body).toBeNull();
    const err = next.error();
    expect(err).toBeInstanceOf(ValidationError);
    expect((err as ValidationError).statusCode).toBe(400);
    expect((err as ValidationError).code).toBe("VALIDATION_ERROR");
    expect((err as ValidationError).details).toEqual([
      { path: ["limit"], message: "Invalid input: expected number, received string" },
    ]);
  });

  it("throws ValidationError for invalid route params", () => {
    const schema = z.object({
      params: z.object({ id: z.string().uuid() }),
    });
    const mw = validate(schema);
    const req = fakeReq({}, {}, { id: "not-a-uuid" });
    const res = fakeRes();
    const next = fakeNext();
    mw(req, res, next);
    expect(next.called).toBe(true);
    expect(res.statusCode).toBe(200);
    expect(res.body).toBeNull();
    const err = next.error();
    expect(err).toBeInstanceOf(ValidationError);
    expect((err as ValidationError).statusCode).toBe(400);
    expect((err as ValidationError).code).toBe("VALIDATION_ERROR");
    expect((err as ValidationError).details).toEqual([
      { path: ["id"], message: "Invalid UUID" },
    ]);
  });

  it("calls next with no error and leaves the request untouched for valid input", () => {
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
    expect(next.error()).toBeNull();
    expect(res.statusCode).toBe(200);
    expect(res.body).toBeNull();
  });

  it("throws ValidationError from every validated target", () => {
    const schema = z.object({
      body: z.object({ email: z.string().email() }),
      query: z.object({ limit: z.number() }),
    });
    const mw = validate(schema);
    const req = fakeReq({ email: "bad" }, { limit: "nope" });
    const res = fakeRes();
    const next = fakeNext();
    mw(req, res, next);
    expect(next.called).toBe(true);
    expect(res.statusCode).toBe(200);
    expect(res.body).toBeNull();
    const err = next.error() as ValidationError;
    expect(err.statusCode).toBe(400);
    expect(err.code).toBe("VALIDATION_ERROR");
    expect(err.details).toEqual([
      { path: ["email"], message: expect.any(String) },
      { path: ["limit"], message: expect.any(String) },
    ]);
  });

  it("throws ValidationError via registerSchema for a short password", () => {
    const mw = validate(registerSchema);
    const req = fakeReq({ email: "alice@example.com", password: "short" });
    const res = fakeRes();
    const next = fakeNext();
    mw(req, res, next);
    expect(next.called).toBe(true);
    const err = next.error() as ValidationError;
    expect(err.statusCode).toBe(400);
    expect(err.code).toBe("VALIDATION_ERROR");
    const pwDetails = err.details;
    expect(pwDetails.some((d) => d.path.join(".") === "password")).toBe(true);
  });

  it("calls next with no error via registerSchema for valid input", () => {
    const mw = validate(registerSchema);
    const req = fakeReq({ email: "alice@example.com", password: "password123" });
    const res = fakeRes();
    const next = fakeNext();
    mw(req, res, next);
    expect(next.called).toBe(true);
    expect(next.error()).toBeNull();
    expect(res.statusCode).toBe(200);
  });

  it("throws ValidationError via loginSchema for an invalid email", () => {
    const mw = validate(loginSchema);
    const req = fakeReq({ email: "not-an-email", password: "password123" });
    const res = fakeRes();
    const next = fakeNext();
    mw(req, res, next);
    expect(next.called).toBe(true);
    const err = next.error() as ValidationError;
    expect(err.statusCode).toBe(400);
    expect(err.code).toBe("VALIDATION_ERROR");
    const emailDetails = err.details;
    expect(emailDetails.some((d) => d.path.join(".") === "email")).toBe(true);
  });

  it("calls next with no error via loginSchema for valid input", () => {
    const mw = validate(loginSchema);
    const req = fakeReq({ email: "alice@example.com", password: "password123" });
    const res = fakeRes();
    const next = fakeNext();
    mw(req, res, next);
    expect(next.called).toBe(true);
    expect(next.error()).toBeNull();
    expect(res.statusCode).toBe(200);
  });

  it("throws ValidationError via userIdPermissionIdParamsSchema for invalid params", () => {
    const mw = validate(userIdPermissionIdParamsSchema);
    const req = fakeReq({}, {}, { userId: "not-a-uuid", permissionId: "also-not" });
    const res = fakeRes();
    const next = fakeNext();
    mw(req, res, next);
    expect(next.called).toBe(true);
    expect(res.statusCode).toBe(200);
    expect(res.body).toBeNull();
    const err = next.error() as ValidationError;
    expect(err.statusCode).toBe(400);
    expect(err.code).toBe("VALIDATION_ERROR");
  });

  it("calls next with no error via userIdPermissionIdParamsSchema for valid input", () => {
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
    expect(next.error()).toBeNull();
    expect(res.statusCode).toBe(200);
  });
});
