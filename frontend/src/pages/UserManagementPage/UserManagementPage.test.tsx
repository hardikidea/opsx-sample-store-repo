import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { UserManagementPage } from "./UserManagementPage";
import { ApiClient } from "../../shared/lib/client";

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

const VALID_USER_ID = "550e8400-e29b-41d4-a716-446655440000";

describe("UserManagementPage", () => {
  let client: ApiClient;

  beforeEach(() => {
    localStorage.clear();
    client = ApiClient.createNull();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("assigns roles and renders them joined by comma", async () => {
    client.respondWith("POST", `/rbac/users/${VALID_USER_ID}/roles`, json(200, { roles: ["admin", "editor"] }));
    client.respondWith("GET", `/rbac/users/${VALID_USER_ID}/roles`, json(200, { roles: ["admin", "editor"] }));

    render(
      <MemoryRouter initialEntries={["/users"]}>
        <UserManagementPage client={client} />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByTestId("user-id-input"), {
      target: { value: VALID_USER_ID },
    });
    fireEvent.change(screen.getByTestId("role-id-input"), {
      target: { value: "role-1" },
    });
    fireEvent.click(screen.getByTestId("assign-role-button"));

    await waitFor(() =>
      expect(screen.getByTestId("user-roles")).toHaveTextContent("admin, editor")
    );
  });

  it("shows an inline userId error for a non-UUID userId and does not call the API", async () => {
    render(
      <MemoryRouter initialEntries={["/users"]}>
        <UserManagementPage client={client} />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByTestId("user-id-input"), {
      target: { value: "not-a-uuid" },
    });
    fireEvent.change(screen.getByTestId("role-id-input"), {
      target: { value: "role-1" },
    });
    fireEvent.click(screen.getByTestId("assign-role-button"));

    await waitFor(() =>
      expect(screen.getByTestId("user-id-error")).toHaveTextContent("Invalid userId")
    );
    expect(screen.getByTestId("user-roles")).toHaveTextContent("");
  });

  it("shows an inline roleId error when assigning with an empty roleId", async () => {
    render(
      <MemoryRouter initialEntries={["/users"]}>
        <UserManagementPage client={client} />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByTestId("user-id-input"), {
      target: { value: VALID_USER_ID },
    });
    fireEvent.click(screen.getByTestId("assign-role-button"));

    await waitFor(() =>
      expect(screen.getByTestId("role-id-error")).toHaveTextContent(
        "roleId is required"
      )
    );
    expect(screen.getByTestId("user-roles")).toHaveTextContent("");
  });

  it("shows an inline permissionId error when granting with an empty permissionId", async () => {
    render(
      <MemoryRouter initialEntries={["/users"]}>
        <UserManagementPage client={client} />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByTestId("grant-user-id-input"), {
      target: { value: VALID_USER_ID },
    });
    fireEvent.click(screen.getByTestId("grant-permission-button"));

    await waitFor(() =>
      expect(screen.getByTestId("permission-id-error")).toHaveTextContent(
        "permissionId is required"
      )
    );
    expect(screen.getByTestId("user-permissions")).toHaveTextContent("");
  });

  it("grants permissions and renders them joined by comma", async () => {
    client.respondWith("POST", `/rbac/users/${VALID_USER_ID}/permissions`, json(200, { permissions: ["users:read", "users:write"] }));
    client.respondWith("GET", `/rbac/users/${VALID_USER_ID}/permissions`, json(200, { permissions: ["users:read", "users:write"] }));

    render(
      <MemoryRouter initialEntries={["/users"]}>
        <UserManagementPage client={client} />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByTestId("grant-user-id-input"), {
      target: { value: VALID_USER_ID },
    });
    fireEvent.change(screen.getByTestId("permission-id-input"), {
      target: { value: "perm-1" },
    });
    fireEvent.click(screen.getByTestId("grant-permission-button"));

    await waitFor(() =>
      expect(screen.getByTestId("user-permissions")).toHaveTextContent("users:read, users:write")
    );
  });

  it("shows an error when assigning a role fails", async () => {
    client.respondWith("POST", `/rbac/users/${VALID_USER_ID}/roles`, json(500, { error: "failed to assign role" }));

    render(
      <MemoryRouter initialEntries={["/users"]}>
        <UserManagementPage client={client} />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByTestId("user-id-input"), {
      target: { value: VALID_USER_ID },
    });
    fireEvent.change(screen.getByTestId("role-id-input"), {
      target: { value: "role-1" },
    });
    fireEvent.click(screen.getByTestId("assign-role-button"));

    await waitFor(() =>
      expect(screen.getByTestId("user-management-error")).toHaveTextContent("Server error. Try again later.")
    );
  });

  it("shows an error when granting a permission fails", async () => {
    client.respondWith("POST", `/rbac/users/${VALID_USER_ID}/permissions`, json(409, { error: "permission already exists" }));

    render(
      <MemoryRouter initialEntries={["/users"]}>
        <UserManagementPage client={client} />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByTestId("grant-user-id-input"), {
      target: { value: VALID_USER_ID },
    });
    fireEvent.change(screen.getByTestId("permission-id-input"), {
      target: { value: "perm-1" },
    });
    fireEvent.click(screen.getByTestId("grant-permission-button"));

    await waitFor(() =>
      expect(screen.getByTestId("user-management-error")).toHaveTextContent("Already exists.")
    );
  });

  it("shows an error when POST assign succeeds but loading roles fails", async () => {
    client.respondWith("POST", `/rbac/users/${VALID_USER_ID}/roles`, json(200, { roles: ["admin"] }));
    client.respondWith("GET", `/rbac/users/${VALID_USER_ID}/roles`, json(500, { error: "failed to load" }));

    render(
      <MemoryRouter initialEntries={["/users"]}>
        <UserManagementPage client={client} />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByTestId("user-id-input"), {
      target: { value: VALID_USER_ID },
    });
    fireEvent.change(screen.getByTestId("role-id-input"), {
      target: { value: "role-1" },
    });
    fireEvent.click(screen.getByTestId("assign-role-button"));

    await waitFor(() =>
      expect(screen.getByTestId("user-management-error")).toHaveTextContent("Server error. Try again later.")
    );
  });

  it("shows an error when POST grant succeeds but loading permissions fails", async () => {
    client.respondWith("POST", `/rbac/users/${VALID_USER_ID}/permissions`, json(200, { permissions: ["users:read"] }));
    client.respondWith("GET", `/rbac/users/${VALID_USER_ID}/permissions`, json(404, { error: "not found" }));

    render(
      <MemoryRouter initialEntries={["/users"]}>
        <UserManagementPage client={client} />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByTestId("grant-user-id-input"), {
      target: { value: VALID_USER_ID },
    });
    fireEvent.change(screen.getByTestId("permission-id-input"), {
      target: { value: "perm-1" },
    });
    fireEvent.click(screen.getByTestId("grant-permission-button"));

    await waitFor(() =>
      expect(screen.getByTestId("user-management-error")).toHaveTextContent("Not found.")
    );
  });

  it("renders no error element when there is no error", async () => {
    client.respondWith("GET", `/rbac/users/${VALID_USER_ID}/roles`, json(200, { roles: [] }));

    render(
      <MemoryRouter initialEntries={["/users"]}>
        <UserManagementPage client={client} />
      </MemoryRouter>
    );

    expect(screen.queryByTestId("user-management-error")).toBeNull();
    expect(screen.getByTestId("user-roles")).toHaveTextContent("");
  });

  it("shows a not-found error when loading user roles 404s after assign", async () => {
    client.respondWith("POST", `/rbac/users/${VALID_USER_ID}/roles`, json(200, { roles: ["admin"] }));
    client.respondWith("GET", `/rbac/users/${VALID_USER_ID}/roles`, json(404, { error: "user not found" }));

    render(
      <MemoryRouter initialEntries={["/users"]}>
        <UserManagementPage client={client} />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByTestId("user-id-input"), {
      target: { value: VALID_USER_ID },
    });
    fireEvent.change(screen.getByTestId("role-id-input"), {
      target: { value: "role-1" },
    });
    fireEvent.click(screen.getByTestId("assign-role-button"));

    await waitFor(() =>
      expect(screen.getByTestId("user-management-error")).toHaveTextContent("Not found.")
    );
  });
});
