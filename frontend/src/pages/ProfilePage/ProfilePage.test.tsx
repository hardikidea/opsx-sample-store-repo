import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { ProfilePage } from "./ProfilePage";
import { ApiClient } from "../../shared/lib/client";

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("ProfilePage", () => {
  let client: ApiClient;

  beforeEach(() => {
    localStorage.clear();
    client = ApiClient.createNull();
    client.respondWith(
      "GET",
      "/auth/me",
      json(200, {
        id: "user-1",
        email: "user@example.com",
        roles: ["admin", "user"],
        permissions: ["users:read", "roles:write"],
      })
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("fetches /auth/me and renders user fields", async () => {
    render(
      <MemoryRouter initialEntries={["/profile"]}>
        <ProfilePage client={client} />
      </MemoryRouter>
    );

    await waitFor(() =>
      expect(screen.getByTestId("profile-email")).toHaveTextContent("user@example.com")
    );
    expect(screen.getByTestId("profile-id")).toHaveTextContent("user-1");
    expect(screen.getByTestId("profile-roles")).toHaveTextContent("admin, user");
    expect(screen.getByTestId("profile-permissions")).toHaveTextContent(
      "users:read, roles:write"
    );
  });

  it("shows a not-found message when the profile request 404s", async () => {
    client.respondWith("GET", "/auth/me", json(404, { error: "user not found" }));

    render(
      <MemoryRouter initialEntries={["/profile"]}>
        <ProfilePage client={client} />
      </MemoryRouter>
    );

    await waitFor(() =>
      expect(screen.getByTestId("profile-error")).toHaveTextContent("Not found.")
    );
  });
});
