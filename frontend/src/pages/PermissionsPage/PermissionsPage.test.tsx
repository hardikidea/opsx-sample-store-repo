import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { PermissionsPage } from "./PermissionsPage";
import { ApiClient } from "../../shared/lib/client";

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("PermissionsPage", () => {
  let client: ApiClient;

  beforeEach(() => {
    localStorage.clear();
    client = ApiClient.createNull();
    client.respondWith("GET", "/rbac/permissions", json(200, { permissions: [] }));
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("lists permissions from /rbac/permissions", async () => {
    client.respondWith("GET", "/rbac/permissions", json(200, {
      permissions: [{ id: "p1", key: "users:read", resource: "users", action: "read" }],
    }));

    render(
      <MemoryRouter initialEntries={["/permissions"]}>
        <PermissionsPage client={client} />
      </MemoryRouter>
    );

    await waitFor(() =>
      expect(screen.getByTestId("permission-item")).toHaveTextContent("users:read")
    );
  });

  it("creates a permission and refreshes the list", async () => {
    client.respondWith("POST", "/rbac/permissions", json(201, {
      permission: { id: "p1", key: "roles:write", resource: "roles", action: "write" },
    }));
    client.respondWith("GET", "/rbac/permissions", json(200, {
      permissions: [{ id: "p1", key: "roles:write", resource: "roles", action: "write" }],
    }));

    render(
      <MemoryRouter initialEntries={["/permissions"]}>
        <PermissionsPage client={client} />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByTestId("permission-key-input"), {
      target: { value: "roles:write" },
    });
    fireEvent.change(screen.getByTestId("permission-resource-input"), {
      target: { value: "roles" },
    });
    fireEvent.change(screen.getByTestId("permission-action-input"), {
      target: { value: "write" },
    });
    fireEvent.click(screen.getByTestId("create-permission-button"));

    await waitFor(() =>
      expect(screen.getByTestId("permission-item")).toHaveTextContent("roles:write")
    );
  });

  it("shows inline validation errors when required fields are missing", async () => {
    render(
      <MemoryRouter initialEntries={["/permissions"]}>
        <PermissionsPage client={client} />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByTestId("create-permission-button"));

    await waitFor(() =>
      expect(screen.getByTestId("permission-key-error")).toHaveTextContent(
        "Key is required"
      )
    );
    await waitFor(() =>
      expect(screen.getByTestId("permission-resource-error")).toHaveTextContent(
        "Resource is required"
      )
    );
    await waitFor(() =>
      expect(screen.getByTestId("permission-action-error")).toHaveTextContent(
        "Action is required"
      )
    );
    expect(screen.queryByTestId("permission-item")).toBeNull();
  });
});
