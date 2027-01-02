import { describe, it, expect } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { ApiError } from "../api/client";
import { useLoginScreen } from "./useLoginScreen";

function makeAuth(loginImpl: () => Promise<void>) {
  return {
    login: loginImpl,
    isAuthenticated: () => false,
    getToken: () => null,
    logout: async () => {},
    onAuthStateChange: () => () => {},
  } as any;
}

describe("useLoginScreen", () => {
  it("exposes per-field details for a 400 validation error", async () => {
    const details = [{ path: ["email"], message: "Invalid email address" }];
    const auth = makeAuth(async () => {
      throw new ApiError(400, "validation failed", "VALIDATION_ERROR", details);
    });
    const { result } = renderHook(() => useLoginScreen(auth));
    act(() => {
      result.current.handleEmailChange(
        { currentTarget: { value: "user@example.com" } } as any
      );
      result.current.handlePasswordChange(
        { currentTarget: { value: "password1" } } as any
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

  it("starts with empty details and keeps them empty on a non-400 error", async () => {
    const auth = makeAuth(async () => {
      throw new ApiError(500, "boom", "INTERNAL_ERROR");
    });
    const { result } = renderHook(() => useLoginScreen(auth));
    expect(result.current.details).toEqual([]);
    await act(async () => {
      await result.current.handleSubmit(
        { preventDefault: () => {} } as any
      );
    });
    expect(result.current.details).toEqual([]);
  });
});
