import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { type ApiClient } from "../../../shared/lib/client";
import { TokenStorage } from "../services/storage";
import { createAuthState, type AuthState } from "./auth-state";

function fakeClient(overrides: Record<string, unknown> = {}): ApiClient {
  return {
    post: vi.fn().mockResolvedValue(overrides),
    get: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  } as unknown as ApiClient;
}

describe("createAuthState", () => {
  let storage: TokenStorage;
  let auth: AuthState;

  beforeEach(() => {
    localStorage.clear();
    storage = TokenStorage.createNull();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  function loginClient(): ApiClient {
    return fakeClient({ accessToken: "access-1", refreshToken: "refresh-1" });
  }

  it("isAuthenticated is false when no token is stored", () => {
    auth = createAuthState({ client: loginClient(), storage, onNavigate: () => {} });
    expect(auth.isAuthenticated()).toBe(false);
    expect(auth.getToken()).toBeNull();
  });

  it("login stores access+refresh tokens, authenticates, and navigates to /profile", async () => {
    const client = loginClient();
    const navigate = vi.fn();
    auth = createAuthState({ client, storage, onNavigate: navigate });
    expect(auth.isAuthenticated()).toBe(false);

    await auth.login("user@example.com", "password");

    expect(client.post).toHaveBeenCalledTimes(1);
    expect(client.post).toHaveBeenCalledWith("/auth/login", {
      email: "user@example.com",
      password: "password",
    });
    expect(storage.getAccessToken()).toBe("access-1");
    expect(storage.getRefreshToken()).toBe("refresh-1");
    expect(auth.isAuthenticated()).toBe(true);
    expect(auth.getToken()).toBe("access-1");
    expect(navigate).toHaveBeenCalledWith("/profile");
  });

  it("logout clears tokens and navigates to /login", async () => {
    const navigate = vi.fn();
    auth = createAuthState({ client: loginClient(), storage, onNavigate: navigate });
    storage.setAccessToken("access-1");
    storage.setRefreshToken("refresh-1");
    expect(auth.isAuthenticated()).toBe(true);

    await auth.logout();

    expect(storage.getAccessToken()).toBeNull();
    expect(storage.getRefreshToken()).toBeNull();
    expect(auth.isAuthenticated()).toBe(false);
    expect(navigate).toHaveBeenCalledWith("/login");
  });

  it("onAuthStateChange notifies listeners on login and logout", async () => {
    const navigate = vi.fn();
    auth = createAuthState({ client: loginClient(), storage, onNavigate: navigate });
    const listener = vi.fn();
    const unsubscribe = auth.onAuthStateChange(listener);

    await auth.login("user@example.com", "password");
    expect(listener).toHaveBeenLastCalledWith(true);

    await auth.logout();
    expect(listener).toHaveBeenLastCalledWith(false);

    unsubscribe();
    await auth.login("user@example.com", "password");
    expect(listener).toHaveBeenCalledTimes(2);
  });
});
