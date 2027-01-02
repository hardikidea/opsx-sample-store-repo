import { describe, it, expect } from "vitest";
import { createLogMessage } from "../index.js";

describe("index startup", () => {
  it("creates the correct startup log message", () => {
    expect(createLogMessage(3000)).toBe("backend listening on http://localhost:3000");
    expect(createLogMessage(8080)).toBe("backend listening on http://localhost:8080");
  });
});
