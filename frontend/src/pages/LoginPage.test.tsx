import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { LoginPage } from "./LoginPage";
import { TokenStorage } from "../auth/storage";
import { createAuthState, type AuthState } from "../auth/auth-state";
import { ApiClient } from "../api/client";

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

let auth: AuthState;
let client: ApiClient;
let storage: TokenStorage;
let navigateCalls: string[];

describe("LoginPage", () => {
  beforeEach(() => {
    localStorage.clear();
    navigateCalls = [];
    storage = TokenStorage.createNull();
    client = ApiClient.createNull();
    client.respondWith(
      "POST",
      "/auth/login",
      json(200, { accessToken: "access-1", refreshToken: "refresh-1" })
    );
    auth = createAuthState({ client, storage, onNavigate: (to) => navigateCalls.push(to) });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("submits credentials, stores tokens, and navigates to /profile", async () => {
    render(
      <MemoryRouter initialEntries={["/login"]}>
        <LoginPage auth={auth} />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByTestId("email-input"), {
      target: { value: "user@example.com" },
    });
    fireEvent.change(screen.getByTestId("password-input"), {
      target: { value: "password1" },
    });
    fireEvent.click(screen.getByTestId("login-button"));

    await waitFor(() => expect(storage.getAccessToken()).toBe("access-1"));
    expect(storage.getRefreshToken()).toBe("refresh-1");
    await waitFor(() => expect(navigateCalls).toContain("/profile"));
  });

  it("shows an error when login fails and does not navigate", async () => {
    client.respondWith("POST", "/auth/login", json(401, { error: "invalid credentials" }));

    render(
      <MemoryRouter initialEntries={["/login"]}>
        <LoginPage auth={auth} />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByTestId("email-input"), {
      target: { value: "user@example.com" },
    });
    fireEvent.change(screen.getByTestId("password-input"), {
      target: { value: "wrong" },
    });
    fireEvent.click(screen.getByTestId("login-button"));

    await waitFor(() =>
      expect(screen.getByTestId("login-error")).toHaveTextContent(
        "Invalid credentials"
      )
    );
    expect(navigateCalls).not.toContain("/profile");
  });
});
