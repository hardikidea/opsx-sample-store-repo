import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { bootstrap } from "../index.js";
import { Logger } from "../infrastructure/logger.js";

describe("index startup", () => {
  let logSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
  });

  afterEach(() => {
    logSpy.mockRestore();
  });

  it("logs via logger.info instead of console.log", async () => {
    await bootstrap(Logger.createNull()).catch(() => {});
    expect(logSpy).not.toHaveBeenCalled();
  });
});
