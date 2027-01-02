import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { type ReactNode } from "react";
import { TokenStorage } from "./services/storage";
import { ApiClient } from "../../shared/lib/client";
import { AuthProvider } from "./auth-context";
import { useAuth } from "./hooks/useAuth";

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("AuthProvider / useAuth", () => {
  let storage: TokenStorage;
  let client: ApiClient;

  beforeEach(() => {
    storage = TokenStorage.createNull();
    client = ApiClient.createNull();
    client.respondWith(
      "POST",
      "/auth/login",
      json(200, { accessToken: "access-1", refreshToken: "refresh-1" })
    );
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

    expect(storage.getAccessToken()).toBe("access-1");
    expect(storage.getRefreshToken()).toBe("refresh-1");
    expect(result.current.isAuthenticated()).toBe(true);
    expect(result.current.getToken()).toBe("access-1");
    expect(listener).toHaveBeenLastCalledWith(true);
  });

  it("login throws when no access token is returned and stays unauthenticated", async () => {
    client.respondWith("POST", "/auth/login", json(200, { error: "no token" }));
    const { result } = renderUseAuth();
    await expect(
      result.current.login("user@example.com", "password")
    ).rejects.toThrow();
    expect(result.current.isAuthenticated()).toBe(false);
    expect(result.current.getToken()).toBeNull();
  });

  it("logout clears tokens and notifies listeners with false", async () => {
    storage.setAccessToken("access-1");
    storage.setRefreshToken("refresh-1");
    const { result } = renderUseAuth();
    const listener = vi.fn();
    result.current.onAuthStateChange(listener);
    expect(result.current.isAuthenticated()).toBe(true);

    await act(async () => {
      await result.current.logout();
    });

    expect(storage.getAccessToken()).toBeNull();
    expect(storage.getRefreshToken()).toBeNull();
    expect(result.current.isAuthenticated()).toBe(false);
    expect(result.current.getToken()).toBeNull();
    expect(listener).toHaveBeenLastCalledWith(false);
  });

  it("unsubscribe stops future notifications", async () => {
    const { result } = renderUseAuth();
    const listener = vi.fn();
    const unsubscribe = result.current.onAuthStateChange(listener);
    unsubscribe();

    await act(async () => {
      await result.current.login("user@example.com", "password");
    });

    expect(listener).not.toHaveBeenCalled();
  });

  it("useAuth throws when used outside an AuthProvider", () => {
    let captured: Error | null = null;
    renderHook(
      () => {
        try {
          useAuth();
        } catch (err) {
          captured = err as Error;
        }
      },
      { wrapper: ({ children }: { children: ReactNode }) => <>{children}</> }
    );
    expect(captured).not.toBeNull();
    expect(captured!.message).toBe(
      "useAuth must be used within an AuthProvider"
    );
  });

  it("context value is stable across re-renders", () => {
    const { result, rerender } = renderUseAuth();
    const first = result.current;
    rerender();
    expect(result.current).toBe(first);
  });
});
