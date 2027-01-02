import { type ApiClient } from "../../../shared/lib/client";
import { TokenStorage } from "../services/storage";

export interface AuthState {
  isAuthenticated(): boolean;
  getToken(): string | null;
  login(email: string, password: string): Promise<void>;
  logout(): Promise<void>;
  onAuthStateChange(callback: (authenticated: boolean) => void): () => void;
}

export interface CreateAuthStateOptions {
  client: ApiClient;
  storage: TokenStorage;
  onNavigate: (to: string) => void;
}

export function createAuthState(
  options: CreateAuthStateOptions
): AuthState {
  const { client, storage, onNavigate } = options;
  const listeners = new Set<(authenticated: boolean) => void>();

  function isAuthenticated(): boolean {
    return storage.getAccessToken() !== null;
  }

  function getToken(): string | null {
    return storage.getAccessToken();
  }

  function notify(): void {
    const authenticated = isAuthenticated();
    listeners.forEach((callback) => callback(authenticated));
  }

  async function login(email: string, password: string): Promise<void> {
    const response = await client.post<{
      accessToken?: string;
      refreshToken?: string;
    }>("/auth/login", { email, password });

    if (!response.accessToken) {
      throw new Error("login failed: no access token returned");
    }

    storage.setAccessToken(response.accessToken);
    if (response.refreshToken) {
      storage.setRefreshToken(response.refreshToken);
    }
    notify();
    onNavigate("/profile");
  }

  async function logout(): Promise<void> {
    storage.clear();
    notify();
    onNavigate("/login");
  }

  function onAuthStateChange(
    callback: (authenticated: boolean) => void
  ): () => void {
    listeners.add(callback);
    return () => {
      listeners.delete(callback);
    };
  }

  return { isAuthenticated, getToken, login, logout, onAuthStateChange };
}
