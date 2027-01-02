import { describe, it, expect } from "vitest";
import { readFileSync } from "fs";
import { fileURLToPath } from "url";

describe("index startup", () => {
  it("uses logger.info instead of console.log", () => {
    const filePath = fileURLToPath(new URL("../index.ts", import.meta.url));
    const source = readFileSync(filePath, "utf-8");
    expect(source).not.toContain("console.log");
    expect(source).toContain("log.info(`backend listening");
  });
});
