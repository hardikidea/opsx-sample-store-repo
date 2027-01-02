import { describe, it, expect, vi } from "vitest";
import { registerUnhandledRejectionHandler } from "./unhandled-rejection";

describe("registerUnhandledRejectionHandler", () => {
  it("invokes the provided handler on unhandled rejection", () => {
    const handler = vi.fn();
    registerUnhandledRejectionHandler(handler);

    const event = new Event("unhandledrejection") as unknown as PromiseRejectionEvent;
    window.dispatchEvent(event as unknown as Event);

    expect(handler).toHaveBeenCalledTimes(1);
    expect(handler).toHaveBeenCalledWith(event);
  });
});
