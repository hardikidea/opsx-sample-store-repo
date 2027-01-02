import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { TokenStorage } from "../features/auth";
import { AuthProvider, useAuth } from "../features/auth";
import { ApiClient } from "../shared/lib/client";
import { RequireAuth, createRouter } from "./router";

function fakeClient(): ApiClient {
  return ApiClient.createNull();
}

function renderWithAuth(ui: React.ReactElement, isAuthenticated: boolean) {
  const storage = TokenStorage.createNull();
  if (!isAuthenticated) {
    storage.clear();
  } else {
    storage.setAccessToken("access-1");
  }
  render(
    <MemoryRouter initialEntries={["/roles"]}>
      <AuthProvider client={fakeClient()} storage={storage} onNavigate={() => {}}>
        {ui}
      </AuthProvider>
    </MemoryRouter>
  );
}

describe("RequireAuth", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("redirects unauthenticated users to /login", async () => {
    renderWithAuth(
      <Routes>
        <Route path="/login" element={<div data-testid="login-page">Login</div>} />
        <Route
          path="/roles"
          element={
            <RequireAuth>
              <div data-testid="roles-page">Roles</div>
            </RequireAuth>
          }
        />
      </Routes>,
      false
    );

    await waitFor(() =>
      expect(screen.getByTestId("login-page")).toHaveTextContent("Login")
    );
    expect(screen.queryByTestId("roles-page")).toBeNull();
  });

  it("renders protected content when authenticated", () => {
    renderWithAuth(
      <Routes>
        <Route path="/login" element={<div data-testid="login-page">Login</div>} />
        <Route
          path="/roles"
          element={
            <RequireAuth>
              <div data-testid="roles-page">Roles</div>
            </RequireAuth>
          }
        />
      </Routes>,
      true
    );

    expect(screen.getByTestId("roles-page")).toHaveTextContent("Roles");
    expect(screen.queryByTestId("login-page")).toBeNull();
  });
});

describe("createRouter", () => {
  it("returns routes for all pages with auth guard on protected routes", () => {
    const client = fakeClient();

    const routes = createRouter(client);

    const paths = routes.map((r) => r.path);
    expect(paths).toEqual(["/login", "/profile", "/roles", "/permissions", "/users"]);

    const loginElement = routes.find((r) => r.path === "/login")?.element;
    expect(loginElement).toBeDefined();

    const protectedRoutes = routes.filter((r) => r.path !== "/login");
    protectedRoutes.forEach((route) => {
      expect(route.element).toBeDefined();
      expect((route.element as React.ReactElement).type).toBe(RequireAuth);
    });
  });

  it("useAuth is available inside RequireAuth", () => {
    let captured: ReturnType<typeof useAuth> | undefined;
    const TestComp = () => {
      captured = useAuth();
      return null;
    };
    const storage = TokenStorage.createNull();
    storage.setAccessToken("access-1");
    render(
      <MemoryRouter initialEntries={["/roles"]}>
        <AuthProvider
          client={fakeClient()}
          storage={storage}
          onNavigate={() => {}}>
          <RequireAuth>
            <TestComp />
          </RequireAuth>
        </AuthProvider>
      </MemoryRouter>
    );
    expect(captured).toBeDefined();
    if (!captured) throw new Error("Expected captured useAuth value");
    expect(typeof captured.isAuthenticated).toBe("function");
    expect(typeof captured.login).toBe("function");
    expect(typeof captured.logout).toBe("function");
  });
});
