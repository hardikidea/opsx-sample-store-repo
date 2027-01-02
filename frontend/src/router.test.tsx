import { describe, it, expect, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { AuthState } from "./auth/auth-state";
import { RequireAuth, createRouter } from "./router";
import type { ApiClient } from "./api/client";

function fakeClient(): ApiClient {
  return {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  } as unknown as ApiClient;
}

function fakeAuth(isAuthenticated: boolean): AuthState {
  return {
    isAuthenticated: () => isAuthenticated,
    getToken: vi.fn(),
    login: vi.fn(),
    logout: vi.fn(),
    onAuthStateChange: vi.fn(() => () => {}),
  } as unknown as AuthState;
}

describe("RequireAuth", () => {
  it("redirects unauthenticated users to /login", async () => {
    const auth = fakeAuth(false);
    render(
      <MemoryRouter initialEntries={["/roles"]}>
        <Routes>
          <Route path="/login" element={<div data-testid="login-page">Login</div>} />
          <Route
            path="/roles"
            element={
              <RequireAuth auth={auth}>
                <div data-testid="roles-page">Roles</div>
              </RequireAuth>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() =>
      expect(screen.getByTestId("login-page")).toHaveTextContent("Login")
    );
    expect(screen.queryByTestId("roles-page")).toBeNull();
  });

  it("renders protected content when authenticated", () => {
    const auth = fakeAuth(true);
    render(
      <MemoryRouter initialEntries={["/roles"]}>
        <Routes>
          <Route path="/login" element={<div data-testid="login-page">Login</div>} />
          <Route
            path="/roles"
            element={
              <RequireAuth auth={auth}>
                <div data-testid="roles-page">Roles</div>
              </RequireAuth>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByTestId("roles-page")).toHaveTextContent("Roles");
    expect(screen.queryByTestId("login-page")).toBeNull();
  });
});

describe("createRouter", () => {
  it("returns routes for all pages with auth guard on protected routes", () => {
    const client = fakeClient();
    const auth = fakeAuth(true);

    const routes = createRouter(client, auth);

    const paths = routes.map((r) => r.path);
    expect(paths).toEqual(["/login", "/profile", "/roles", "/permissions", "/users"]);

    // Login is public; all others are wrapped in RequireAuth
    const loginElement = routes.find((r) => r.path === "/login")?.element;
    expect(loginElement).toBeDefined();

    const protectedRoutes = routes.filter((r) => r.path !== "/login");
    protectedRoutes.forEach((route) => {
      expect(route.element).toBeDefined();
      // Each protected route wraps its page in RequireAuth
      expect((route.element as React.ReactElement).type).toBe(RequireAuth);
    });
  });
});
