import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { renderHook, render, act } from "@testing-library/react";
import { type ReactNode } from "react";
import { TokenStorage } from "./storage";
import { type ApiClient } from "../api/client";
import { AuthProvider, useAuth } from "./auth-context";

function makeClient(): ApiClient {
  return {
    post: vi.fn().mockResolvedValue({ accessToken: "access-1", refreshToken: "refresh-1" }),
    get: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  } as unknown as ApiClient;
}

describe("AuthProvider / useAuth", () => {
  let storage: TokenStorage;
  let client: ApiClient;

  beforeEach(() => {
    storage = TokenStorage.createNull();
    client = makeClient();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  function renderUseAuth() {
    return renderHook(() => useAuth(), {
      wrapper: ({ children }: { children: ReactNode }) => (
        <AuthProvider storage={storage} client={client} onNavigate={() => {}}>
          {children}
        </AuthProvider>
      ),
    });
  }

  it("isAuthenticated is false and getToken is null when no token is stored", () => {
    const { result } = renderUseAuth();
    expect(result.current.isAuthenticated()).toBe(false);
    expect(result.current.getToken()).toBeNull();
  });

  it("login stores access+refresh tokens, authenticates, and notifies listeners", async () => {
    const { result } = renderUseAuth();
    const listener = vi.fn();
    result.current.onAuthStateChange(listener);

    await act(async () => {
      await result.current.login("user@example.com", "password");
    });

    expect(client.post).toHaveBeenCalledTimes(1);
    expect(client.post).toHaveBeenCalledWith("/auth/login", {
      email: "user@example.com",
      password: "password",
    });
    expect(storage.getAccessToken()).toBe("access-1");
    expect(storage.getRefreshToken()).toBe("refresh-1");
    expect(result.current.isAuthenticated()).toBe(true);
    expect(result.current.getToken()).toBe("access-1");
    expect(listener).toHaveBeenLastCalledWith(true);
  });

  it("logout clears tokens and notifies listeners", async () => {
    storage.setAccessToken("access-1");
    storage.setRefreshToken("refresh-1");
    const { result } = renderUseAuth();
    expect(result.current.isAuthenticated()).toBe(true);

    await act(async () => {
      await result.current.logout();
    });

    expect(storage.getAccessToken()).toBeNull();
    expect(storage.getRefreshToken()).toBeNull();
    expect(result.current.isAuthenticated()).toBe(false);
    expect(result.current.getToken()).toBeNull();
  });

  it("throws when useAuth is used outside an AuthProvider", () => {
    const TestComp = () => {
      useAuth();
      return null;
    };
    expect(() => render(<TestComp />)).toThrow(
      "useAuth must be used within an AuthProvider"
    );
  });
});
