import { describe, it, expect } from "vitest";
import { Logger } from "../infrastructure/logger.js";
import * as fs from "fs";
import * as path from "path";

const LOG_DIR = path.join(process.cwd(), "logs");

describe("Logger", () => {

  describe("create()", () => {
    it("returns a logger with error, warn, info methods", () => {
      const logger = Logger.create();
      expect(typeof logger.error).toBe("function");
      expect(typeof logger.warn).toBe("function");
      expect(typeof logger.info).toBe("function");
    });

    it("writes error to rotating file without throwing", () => {
      const logger = Logger.create();
      expect(() => logger.error("test error message", { code: 500 })).not.toThrow();
      const files = fs.readdirSync(LOG_DIR);
      expect(files.length).toBeGreaterThan(0);
    });

    it("writes info to rotating file without throwing", () => {
      const logger = Logger.create();
      expect(() => logger.info("backend listening")).not.toThrow();
      const files = fs.readdirSync(LOG_DIR);
      expect(files.length).toBeGreaterThan(0);
    });

    it("writes warn to rotating file without throwing", () => {
      const logger = Logger.create();
      expect(() => logger.warn("test warning")).not.toThrow();
      const files = fs.readdirSync(LOG_DIR);
      expect(files.length).toBeGreaterThan(0);
    });

    it("never throws on repeated calls (resilience)", () => {
      const logger = Logger.create();
      for (let i = 0; i < 50; i++) {
        expect(() => logger.error(`error ${i}`, { index: i })).not.toThrow();
        expect(() => logger.warn(`warn ${i}`)).not.toThrow();
        expect(() => logger.info(`info ${i}`)).not.toThrow();
      }
    });
  });

  describe("createNull()", () => {
    it("returns a logger with error, warn, info methods", () => {
      const logger = Logger.createNull();
      expect(typeof logger.error).toBe("function");
      expect(typeof logger.warn).toBe("function");
      expect(typeof logger.info).toBe("function");
    });

    it("error/warn/info never throw", () => {
      const logger = Logger.createNull();
      expect(() => logger.error("error", { x: 1 })).not.toThrow();
      expect(() => logger.warn("warn", { x: 1 })).not.toThrow();
      expect(() => logger.info("info", { x: 1 })).not.toThrow();
    });
  });
});
