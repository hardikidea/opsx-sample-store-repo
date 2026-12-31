import { describe, it, expect } from "vitest";
import { Clock } from "../infrastructure/clock.js";

describe("Clock", () => {
  it("create() returns the real system time", () => {
    const clock = Clock.create();
    const now = clock.now();

    const parsed = new Date(now);
    expect(parsed.getTime()).toBeGreaterThan(0);
    expect(now).toMatch(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}.\d{3}Z/);
  });

  it("createNull() returns a deterministic stubbed time", () => {
    const clock = Clock.createNull("2024-06-15T12:30:00Z");
    expect(clock.now()).toBe("2024-06-15T12:30:00.000Z");
  });

  it("createNull() defaults to the epoch", () => {
    const clock = Clock.createNull();
    expect(clock.now()).toBe("1970-01-01T00:00:00.000Z");
  });
});
