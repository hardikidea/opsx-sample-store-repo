import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { errorHandler } from "../app.js";
import { Logger } from "../infrastructure/logger.js";
import { readFileSync } from "fs";
import { fileURLToPath } from "url";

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
    expect(res.json).toHaveBeenCalledWith({ error: "internal server error" });
    expect(next).not.toHaveBeenCalled();
  });

  it("app.ts source uses logger.error, not console.error", () => {
    const filePath = fileURLToPath(new URL("../app.ts", import.meta.url));
    const source = readFileSync(filePath, "utf-8");
    expect(source).not.toContain("console.error");
    expect(source).toContain("logger.error(String(err))");
  });
});
