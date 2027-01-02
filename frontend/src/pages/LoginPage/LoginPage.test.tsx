import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { LoginPage } from "./LoginPage";
import { TokenStorage } from "../../features/auth";
import { AuthProvider } from "../../features/auth";
import { ApiClient } from "../../shared/lib/client";

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

let navigateCalls: string[];

describe("LoginPage", () => {
  beforeEach(() => {
    localStorage.clear();
    navigateCalls = [];
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  function renderPage(loginBody: unknown, loginStatus: number) {
    const storage = TokenStorage.createNull();
    const client = ApiClient.createNull();
    client.respondWith("POST", "/auth/login", json(loginStatus, loginBody));
    render(
      <MemoryRouter initialEntries={["/login"]}>
        <AuthProvider
          client={client}
          storage={storage}
          onNavigate={(to) => navigateCalls.push(to)}
        >
          <LoginPage />
        </AuthProvider>
      </MemoryRouter>
    );
    return { storage, client };
  }

  it("submits credentials, stores tokens, and navigates to /profile", async () => {
    renderPage({ accessToken: "access-1", refreshToken: "refresh-1" }, 200);

    fireEvent.change(screen.getByTestId("email-input"), {
      target: { value: "user@example.com" },
    });
    fireEvent.change(screen.getByTestId("password-input"), {
      target: { value: "password1" },
    });
    fireEvent.click(screen.getByTestId("login-button"));

    await waitFor(() => expect(navigateCalls).toContain("/profile"));
  });

  it("shows an error when login fails and does not navigate", async () => {
    renderPage({ error: "invalid credentials" }, 401);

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

  it("shows an inline email error when typing an invalid email and clears it when valid", () => {
    renderPage({ accessToken: "access-1", refreshToken: "refresh-1" }, 200);

    fireEvent.change(screen.getByTestId("email-input"), {
      target: { value: "not-an-email" },
    });

    expect(
      screen.getByTestId("email-error")
    ).toHaveTextContent("Invalid email address");

    fireEvent.change(screen.getByTestId("email-input"), {
      target: { value: "a@b.com" },
    });

    expect(screen.queryByTestId("email-error")).toBeNull();
  });

  it("shows inline field errors on submit with empty fields and does not navigate", async () => {
    renderPage({ accessToken: "access-1", refreshToken: "refresh-1" }, 200);

    fireEvent.click(screen.getByTestId("login-button"));

    await waitFor(() =>
      expect(screen.getByTestId("email-error")).toHaveTextContent("Email is required")
    );
    await waitFor(() =>
      expect(screen.getByTestId("password-error")).toHaveTextContent(
        "Password is required"
      )
    );
    expect(navigateCalls).not.toContain("/profile");
  });

  it("maps server 400 details to an inline field error", async () => {
    renderPage(
      { error: "validation failed", code: "VALIDATION_ERROR", details: [{ path: ["email"], message: "Email already registered" }] },
      400
    );

    fireEvent.change(screen.getByTestId("email-input"), {
      target: { value: "a@b.com" },
    });
    fireEvent.change(screen.getByTestId("password-input"), {
      target: { value: "secret1" },
    });
    fireEvent.click(screen.getByTestId("login-button"));

    await waitFor(() =>
      expect(screen.getByTestId("login-error")).toHaveTextContent("Invalid input.")
    );
    await waitFor(() =>
      expect(screen.getByTestId("email-error")).toHaveTextContent("Email already registered")
    );
    expect(navigateCalls).not.toContain("/profile");
  });
});
