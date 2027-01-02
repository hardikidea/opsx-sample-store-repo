import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { errorHandler } from "../app.js";
import { Logger } from "../infrastructure/logger.js";
import {
  ConflictError,
  ValidationError,
} from "../errors/app-error.js";

describe("app error handler", () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
  });

  it("logs via logger.error instead of console.error", () => {
    const logger = Logger.createNull();
    const handler = errorHandler(logger);
    const req = {} as any;
    const res = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn().mockReturnThis(),
    } as any;
    const next = vi.fn();

    handler(new Error("test error"), req, res, next);

    expect(errorSpy).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({
      error: "internal server error",
      code: "INTERNAL_ERROR",
    });
    expect(next).not.toHaveBeenCalled();
  });

  it("maps AppError subclass to matching status + {error, code}", () => {
    const logger = Logger.createNull();
    const handler = errorHandler(logger);
    const req = {} as any;
    const res = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn().mockReturnThis(),
    } as any;
    const next = vi.fn();

    handler(new ConflictError("email already registered"), req, res, next);

    const body = res.json.mock.calls[0][0];
    expect(res.status).toHaveBeenCalledWith(409);
    expect(body).toEqual({ error: "email already registered", code: "CONFLICT" });
    expect(body).not.toHaveProperty("details");
    expect(next).not.toHaveBeenCalled();
  });

  it("maps ValidationError to 400 with details", () => {
    const logger = Logger.createNull();
    const handler = errorHandler(logger);
    const req = {} as any;
    const res = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn().mockReturnThis(),
    } as any;
    const next = vi.fn();

    const details = [{ path: ["email"], message: "email already registered" }];
    handler(new ValidationError("validation failed", details), req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      error: "validation failed",
      code: "VALIDATION_ERROR",
      details,
    });
    expect(next).not.toHaveBeenCalled();
  });

  it("unexpected error yields sanitized 500, stack not leaked", () => {
    const logger = Logger.createNull();
    const handler = errorHandler(logger);
    const req = {} as any;
    const res = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn().mockReturnThis(),
    } as any;
    const next = vi.fn();

    handler(new Error("unexpected"), req, res, next);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({
      error: "internal server error",
      code: "INTERNAL_ERROR",
    });
    expect(next).not.toHaveBeenCalled();
  });
});
