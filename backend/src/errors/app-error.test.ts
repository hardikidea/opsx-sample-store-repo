import { describe, it, expect } from "vitest";
import {
  AppError,
  ValidationError,
  UnauthorizedError,
  ForbiddenError,
  NotFoundError,
  ConflictError,
  InternalError,
} from "./app-error.js";

describe("AppError taxonomy", () => {
  it("AppError base carries statusCode and code", () => {
    const err = new AppError("boom", 500, "INTERNAL_ERROR");
    expect(err).toBeInstanceOf(Error);
    expect(err.name).toBe("AppError");
    expect(err.message).toBe("boom");
    expect(err.statusCode).toBe(500);
    expect(err.code).toBe("INTERNAL_ERROR");
  });

  it("ValidationError is 400 / VALIDATION_ERROR and carries details", () => {
    const details = [
      { path: ["email"], message: "email already registered" },
    ];
    const err = new ValidationError("validation failed", details);
    expect(err).toBeInstanceOf(AppError);
    expect(err.statusCode).toBe(400);
    expect(err.code).toBe("VALIDATION_ERROR");
    expect(err.details).toEqual(details);
  });

  it("UnauthorizedError is 401 / UNAUTHORIZED", () => {
    const err = new UnauthorizedError("invalid credentials");
    expect(err.statusCode).toBe(401);
    expect(err.code).toBe("UNAUTHORIZED");
  });

  it("ForbiddenError is 403 / FORBIDDEN", () => {
    const err = new ForbiddenError("insufficient permission");
    expect(err.statusCode).toBe(403);
    expect(err.code).toBe("FORBIDDEN");
  });

  it("NotFoundError is 404 / NOT_FOUND", () => {
    const err = new NotFoundError("user not found");
    expect(err.statusCode).toBe(404);
    expect(err.code).toBe("NOT_FOUND");
  });

  it("ConflictError is 409 / CONFLICT", () => {
    const err = new ConflictError("email already registered");
    expect(err.statusCode).toBe(409);
    expect(err.code).toBe("CONFLICT");
  });

  it("InternalError is 500 / INTERNAL_ERROR", () => {
    const err = new InternalError("unexpected failure");
    expect(err.statusCode).toBe(500);
    expect(err.code).toBe("INTERNAL_ERROR");
  });
});
