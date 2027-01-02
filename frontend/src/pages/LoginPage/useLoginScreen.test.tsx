import { describe, it, expect, vi } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { ApiError } from "../../shared/lib/client";
import { type AuthState } from "../../features/auth";
import { useLoginScreen } from "./useLoginScreen";

function makeAuth(loginImpl: (email: string, password: string) => Promise<void>): AuthState {
  return {
    login: vi.fn(loginImpl),
    isAuthenticated: () => false,
    getToken: () => null,
    logout: async () => {},
    onAuthStateChange: () => () => {},
  } as AuthState;
}

const submitEvent = { preventDefault: () => {} } as unknown as React.FormEvent;

describe("useLoginScreen", () => {
  it("validates email on change: sets error when invalid, clears when valid", () => {
    const auth = makeAuth(async () => {});
    const { result } = renderHook(() => useLoginScreen(auth));
    act(() => {
      result.current.setValue("email", "not-an-email");
    });
    expect(result.current.formState.errors.email).toBeDefined();
    act(() => {
      result.current.setValue("email", "a@b.com");
    });
    expect(result.current.formState.errors.email).toBeUndefined();
  });

  it("invalid submit does not call auth.login and populates field errors", async () => {
    const auth = makeAuth(async () => {
      throw new Error("should not be called");
    });
    const { result } = renderHook(() => useLoginScreen(auth));
    await act(async () => {
      await result.current.handleSubmit(submitEvent);
    });
    expect(auth.login).not.toHaveBeenCalled();
    expect(result.current.formState.errors.email).toBe("Email is required");
    expect(result.current.formState.errors.password).toBe("Password is required");
  });

  it("valid submit calls auth.login with the field values", async () => {
    const auth = makeAuth(async () => {});
    const { result } = renderHook(() => useLoginScreen(auth));
    act(() => {
      result.current.setValue("email", "a@b.com");
      result.current.setValue("password", "secret1");
    });
    await act(async () => {
      await result.current.handleSubmit(submitEvent);
    });
    expect(auth.login).toHaveBeenCalledTimes(1);
    expect(auth.login).toHaveBeenCalledWith("a@b.com", "secret1");
  });

  it("maps server 400 details to per-field errors and keeps a form-level message", async () => {
    const details = [{ path: ["email"], message: "Email already registered" }];
    const auth = makeAuth(async () => {
      throw new ApiError(400, "validation failed", "VALIDATION_ERROR", details);
    });
    const { result } = renderHook(() => useLoginScreen(auth));
    act(() => {
      result.current.setValue("email", "a@b.com");
      result.current.setValue("password", "secret1");
    });
    await act(async () => {
      await result.current.handleSubmit(submitEvent);
    });
    expect(result.current.error).toBe("Invalid input.");
    expect(result.current.formState.errors.email).toBe("Email already registered");
    expect(result.current.formState.errors.password).toBeUndefined();
  });

  it("keeps a non-400 error form-level with no field errors", async () => {
    const auth = makeAuth(async () => {
      throw new ApiError(500, "boom", "INTERNAL_ERROR");
    });
    const { result } = renderHook(() => useLoginScreen(auth));
    act(() => {
      result.current.setValue("email", "a@b.com");
      result.current.setValue("password", "secret1");
    });
    await act(async () => {
      await result.current.handleSubmit(submitEvent);
    });
    expect(result.current.error).toBe("Server error. Try again later.");
    expect(result.current.formState.errors.email).toBeUndefined();
    expect(result.current.formState.errors.password).toBeUndefined();
    expect(auth.login).toHaveBeenCalledTimes(1);
  });
});
