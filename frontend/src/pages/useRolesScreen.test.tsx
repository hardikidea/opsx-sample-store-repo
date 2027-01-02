import { describe, it, expect } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { ApiError } from "../api/client";
import { useRolesScreen } from "./useRolesScreen";

function makeClient(impl: () => Promise<unknown>) {
  return {
    post: () => impl(),
    get: () => impl(),
  } as any;
}

describe("useRolesScreen", () => {
  it("exposes per-field details for a 400 validation error", async () => {
    const details = [{ path: ["name"], message: "name is required" }];
    const client = makeClient(async () => {
      throw new ApiError(400, "validation failed", "VALIDATION_ERROR", details);
    });
    const { result } = renderHook(() => useRolesScreen(client));
    act(() => {
      result.current.handleNameChange(
        { currentTarget: { value: "admin" } } as any
      );
    });
    await act(async () => {
      await result.current.handleSubmit(
        { preventDefault: () => {} } as any
      );
    });
    expect(result.current.details).toEqual(details);
    expect(result.current.error).toBe("Invalid input.");
  });

  it("starts with empty details", async () => {
    const client = makeClient(async () => {
      throw new ApiError(500, "boom", "INTERNAL_ERROR");
    });
    const { result } = renderHook(() => useRolesScreen(client));
    expect(result.current.details).toEqual([]);
  });
});
