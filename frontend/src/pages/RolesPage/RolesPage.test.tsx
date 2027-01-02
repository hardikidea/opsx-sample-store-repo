import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { RolesPage } from "./RolesPage";
import { ApiClient } from "../../shared/lib/client";

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("RolesPage", () => {
  let client: ApiClient;

  beforeEach(() => {
    localStorage.clear();
    client = ApiClient.createNull();
    client.respondWith("GET", "/rbac/roles", json(200, { roles: [] }));
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("lists roles from /rbac/roles", async () => {
    client.respondWith("GET", "/rbac/roles", json(200, {
      roles: [{ id: "r1", name: "Admin", description: "Administrator" }],
    }));

    render(
      <MemoryRouter initialEntries={["/roles"]}>
        <RolesPage client={client} />
      </MemoryRouter>
    );

    await waitFor(() =>
      expect(screen.getByTestId("role-item")).toHaveTextContent("Admin - Administrator")
    );
  });

  it("creates a role and refreshes the list", async () => {
    client.respondWith("POST", "/rbac/roles", json(201, {
      role: { id: "r1", name: "Editor", description: "Can edit" },
    }));
    client.respondWith("GET", "/rbac/roles", json(200, {
      roles: [{ id: "r1", name: "Editor", description: "Can edit" }],
    }));

    render(
      <MemoryRouter initialEntries={["/roles"]}>
        <RolesPage client={client} />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByTestId("role-name-input"), {
      target: { value: "Editor" },
    });
    fireEvent.change(screen.getByTestId("role-description-input"), {
      target: { value: "Can edit" },
    });
    fireEvent.click(screen.getByTestId("create-role-button"));

    await waitFor(() =>
      expect(screen.getByTestId("role-item")).toHaveTextContent("Editor")
    );
  });

  it("shows an inline validation error for an empty role name without adding a role", async () => {
    render(
      <MemoryRouter initialEntries={["/roles"]}>
        <RolesPage client={client} />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByTestId("create-role-button"));

    await waitFor(() =>
      expect(screen.getByTestId("role-name-error")).toHaveTextContent(
        "Name is required"
      )
    );
    expect(screen.queryByTestId("role-item")).toBeNull();
  });
});
