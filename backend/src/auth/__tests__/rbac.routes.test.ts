import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { createServer } from "../../app.js";
import { createServer as createHttpServer } from "http";
import { InMemoryUserRepository } from "./in-memory-user.repository.js";
import { InMemoryRefreshTokenRepository } from "./in-memory-refresh-token.repository.js";
import { InMemoryMfaRepository } from "./in-memory-mfa.repository.js";
import { InMemoryPasswordResetRepository } from "./in-memory-password-reset.repository.js";
import { InMemoryRoleRepository } from "./in-memory-role.repository.js";
import { InMemoryPermissionRepository } from "./in-memory-permission.repository.js";
import { InMemoryUserRoleRepository } from "./in-memory-user-role.repository.js";
import { InMemoryUserPermissionRepository } from "./in-memory-user-permission.repository.js";
import { UserService } from "../services/user.service.js";
import { TokenService } from "../token.service.js";
import { MfaService } from "../services/mfa.service.js";
import { authRouter } from "../routes.js";

const TEST_SECRET = "test-secret-key-do-not-use-in-production";

describe("RBAC routes (role and permission management)", () => {
  let server: ReturnType<typeof createHttpServer>;
  let port: number;
  let userService: UserService;
  let tokenService: TokenService;
  let mfaService: MfaService;
  let passwordResetRepo: InMemoryPasswordResetRepository;
  let adminToken: string;
  let userToken: string;
  let regularUserId: string;

  beforeEach(async () => {
    const userRepo = new InMemoryUserRepository();
    const refreshTokenRepo = new InMemoryRefreshTokenRepository();
    const mfaRepo = new InMemoryMfaRepository();
    passwordResetRepo = new InMemoryPasswordResetRepository();
    const roleRepo = new InMemoryRoleRepository();
    const permRepo = new InMemoryPermissionRepository();
    const userRoleRepo = new InMemoryUserRoleRepository();
    const userPermRepo = new InMemoryUserPermissionRepository();

    userService = new UserService(userRepo);
    tokenService = TokenService.createNull(TEST_SECRET);
    mfaService = MfaService.createNull(mfaRepo);

    const adminUser = await userService.createUser(
      "admin@example.com",
      "password123",
      "admin"
    );
    const regularUser = await userService.createUser(
      "user@example.com",
      "password123",
      "user"
    );
    regularUserId = regularUser.id;

    adminToken = tokenService.issueAccessToken({
      sub: adminUser.id,
      roles: ["admin"],
      permissions: ["*:*"],
    });
    userToken = tokenService.issueAccessToken({
      sub: regularUser.id,
      roles: ["user"],
      permissions: [],
    });

    const app = createServer(
      authRouter(
        userService,
        tokenService,
        mfaService,
        refreshTokenRepo,
        passwordResetRepo,
        roleRepo,
        permRepo,
        userRoleRepo,
        userPermRepo
      )
    );
    server = createHttpServer(app);
    await new Promise<void>((resolve) => server.listen(0, resolve));
    const address = server.address();
    port = typeof address === "object" && address ? address.port : 0;
  });

  afterEach(() => {
    if (server) {
      server.close();
    }
  });

  async function request(
    method: string,
    path: string,
    body?: unknown,
    headers?: Record<string, string>
  ) {
    const res = await fetch(`http://localhost:${port}${path}`, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...headers,
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    return {
      status: res.status,
      json: async () => (await res.json()) as any,
    };
  }

  describe("POST /auth/rbac/roles", () => {
    it("creates a role with name and description", async () => {
      const res = await request(
        "POST",
        "/auth/rbac/roles",
        { name: "editor", description: "Edit content" },
        { Authorization: `Bearer ${adminToken}` }
      );
      expect(res.status).toBe(201);
      const body = await res.json();
      expect(body.role.name).toBe("editor");
      expect(body.role.description).toBe("Edit content");
      expect(body.role.id).toBeDefined();
    });

    it("rejects a duplicate role name", async () => {
      await request(
        "POST",
        "/auth/rbac/roles",
        { name: "editor", description: "Edit content" },
        { Authorization: `Bearer ${adminToken}` }
      );
      const res = await request(
        "POST",
        "/auth/rbac/roles",
        { name: "editor", description: "Duplicate" },
        { Authorization: `Bearer ${adminToken}` }
      );
      expect(res.status).toBe(409);
    });

    it("rejects unauthenticated requests", async () => {
      const res = await request("POST", "/auth/rbac/roles", {
        name: "editor",
      });
      expect(res.status).toBe(401);
    });

    it("returns 400 when role name is missing", async () => {
      const res = await request(
        "POST",
        "/auth/rbac/roles",
        { description: "no name" },
        { Authorization: `Bearer ${adminToken}` }
      );
      expect(res.status).toBe(400);
    });

    it("rejects non-admin users", async () => {
      const res = await request(
        "POST",
        "/auth/rbac/roles",
        { name: "editor" },
        { Authorization: `Bearer ${userToken}` }
      );
      expect(res.status).toBe(403);
    });
  });

  describe("GET /auth/rbac/roles", () => {
    it("lists all roles", async () => {
      await request(
        "POST",
        "/auth/rbac/roles",
        { name: "editor", description: "Edit content" },
        { Authorization: `Bearer ${adminToken}` }
      );
      const res = await request("GET", "/auth/rbac/roles", undefined, {
        Authorization: `Bearer ${adminToken}`,
      });
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.roles.length).toBeGreaterThanOrEqual(1);
    });
  });

  describe("POST /auth/rbac/permissions", () => {
    it("creates a permission with key, resource, action", async () => {
      const res = await request(
        "POST",
        "/auth/rbac/permissions",
        { key: "orders:read", resource: "orders", action: "read" },
        { Authorization: `Bearer ${adminToken}` }
      );
      expect(res.status).toBe(201);
      const body = await res.json();
      expect(body.permission.key).toBe("orders:read");
    });

    it("rejects a duplicate permission key", async () => {
      await request(
        "POST",
        "/auth/rbac/permissions",
        { key: "orders:read", resource: "orders", action: "read" },
        { Authorization: `Bearer ${adminToken}` }
      );
      const res = await request(
        "POST",
        "/auth/rbac/permissions",
        { key: "orders:read", resource: "orders", action: "read" },
        { Authorization: `Bearer ${adminToken}` }
      );
      expect(res.status).toBe(409);
    });

    it("returns 400 when permission key/resource/action is missing", async () => {
      const res = await request(
        "POST",
        "/auth/rbac/permissions",
        { key: "orders:read" },
        { Authorization: `Bearer ${adminToken}` }
      );
      expect(res.status).toBe(400);
    });
  });

  describe("POST /auth/rbac/users/:userId/roles", () => {
    it("assigns a role to a user", async () => {
      await request(
        "POST",
        "/auth/rbac/roles",
        { name: "editor" },
        { Authorization: `Bearer ${adminToken}` }
      );
      const rolesRes = await request("GET", "/auth/rbac/roles", undefined, {
        Authorization: `Bearer ${adminToken}`,
      });
      const roles = await rolesRes.json();
      const editorRole = roles.roles.find((r: any) => r.name === "editor");

      const res = await request(
        "POST",
        `/auth/rbac/users/${regularUserId}/roles`,
        { roleId: editorRole.id },
        { Authorization: `Bearer ${adminToken}` }
      );
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.roles.some((r: any) => r.name === "editor")).toBe(true);
    });

    it("rejects assigning an unknown role", async () => {
      const res = await request(
        "POST",
        `/auth/rbac/users/${regularUserId}/roles`,
        { roleId: "unknown-role-id" },
        { Authorization: `Bearer ${adminToken}` }
      );
      expect(res.status).toBe(404);
    });

    it("rejects unauthenticated requests", async () => {
      const res = await request("POST", `/auth/rbac/users/${regularUserId}/roles`, {
        roleId: "role-1",
      });
      expect(res.status).toBe(401);
    });
  });

  describe("GET /auth/rbac/permissions", () => {
    it("lists all permissions", async () => {
      await request(
        "POST",
        "/auth/rbac/permissions",
        { key: "orders:read", resource: "orders", action: "read" },
        { Authorization: `Bearer ${adminToken}` }
      );
      const res = await request("GET", "/auth/rbac/permissions", undefined, {
        Authorization: `Bearer ${adminToken}`,
      });
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.permissions.length).toBeGreaterThanOrEqual(1);
    });
  });

  describe("GET /auth/me carries roles and permissions", () => {
    it("returns roles and permissions for admin", async () => {
      const res = await request("GET", "/auth/me", undefined, {
        Authorization: `Bearer ${adminToken}`,
      });
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.user.roles).toContain("admin");
      expect(body.user.permissions).toContain("*:*");
    });

    it("returns roles and permissions for regular user", async () => {
      const res = await request("GET", "/auth/me", undefined, {
        Authorization: `Bearer ${userToken}`,
      });
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.user.roles).toContain("user");
    });
  });

  describe("GET /auth/admin is guarded by requireRole", () => {
    it("grants access to admin user", async () => {
      const res = await request("GET", "/auth/admin", undefined, {
        Authorization: `Bearer ${adminToken}`,
      });
      expect(res.status).toBe(200);
    });

    it("denies access to regular user", async () => {
      const res = await request("GET", "/auth/admin", undefined, {
        Authorization: `Bearer ${userToken}`,
      });
      expect(res.status).toBe(403);
    });
  });

  describe("PATCH /auth/rbac/roles/:id", () => {
    it("updates a role's name and description", async () => {
      const createRes = await request(
        "POST",
        "/auth/rbac/roles",
        { name: "editor", description: "Edit content" },
        { Authorization: `Bearer ${adminToken}` }
      );
      const roleId = (await createRes.json()).role.id;

      const res = await request(
        "PATCH",
        `/auth/rbac/roles/${roleId}`,
        { name: "super-editor", description: "Extended edit" },
        { Authorization: `Bearer ${adminToken}` }
      );
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.role.name).toBe("super-editor");
      expect(body.role.description).toBe("Extended edit");
    });

    it("returns 400 validation error for unknown role", async () => {
      const res = await request(
        "PATCH",
        "/auth/rbac/roles/unknown-id",
        { name: "new" },
        { Authorization: `Bearer ${adminToken}` }
      );
      const body = await res.json();
      expect(res.status).toBe(400);
      expect(body.error).toBe("validation failed");
    });
  });

  describe("DELETE /auth/rbac/roles/:id", () => {
    it("deletes a role", async () => {
      const createRes = await request(
        "POST",
        "/auth/rbac/roles",
        { name: "temp-role" },
        { Authorization: `Bearer ${adminToken}` }
      );
      const roleId = (await createRes.json()).role.id;

      const res = await request(
        "DELETE",
        `/auth/rbac/roles/${roleId}`,
        undefined,
        { Authorization: `Bearer ${adminToken}` }
      );
      expect(res.status).toBe(200);

      const getRes = await request(
        "GET",
        `/auth/rbac/roles/${roleId}`,
        undefined,
        { Authorization: `Bearer ${adminToken}` }
      );
      expect(getRes.status).toBe(404);
    });

    it("returns 400 validation error for unknown role", async () => {
      const res = await request(
        "DELETE",
        "/auth/rbac/roles/unknown-id",
        undefined,
        { Authorization: `Bearer ${adminToken}` }
      );
      const body = await res.json();
      expect(res.status).toBe(400);
      expect(body.error).toBe("validation failed");
    });
  });

  describe("GET /auth/rbac/roles/:id", () => {
    it("returns a single role", async () => {
      const createRes = await request(
        "POST",
        "/auth/rbac/roles",
        { name: "viewer", description: "Read only" },
        { Authorization: `Bearer ${adminToken}` }
      );
      const roleId = (await createRes.json()).role.id;

      const res = await request(
        "GET",
        `/auth/rbac/roles/${roleId}`,
        undefined,
        { Authorization: `Bearer ${adminToken}` }
      );
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.role.name).toBe("viewer");
    });

    it("returns 400 validation error for unknown role", async () => {
      const res = await request(
        "GET",
        "/auth/rbac/roles/unknown-id",
        undefined,
        { Authorization: `Bearer ${adminToken}` }
      );
      const body = await res.json();
      expect(res.status).toBe(400);
      expect(body.error).toBe("validation failed");
    });
  });

  describe("POST /auth/rbac/users/:userId/permissions", () => {
    it("grants a direct permission to a user", async () => {
      const permRes = await request(
        "POST",
        "/auth/rbac/permissions",
        { key: "orders:read", resource: "orders", action: "read" },
        { Authorization: `Bearer ${adminToken}` }
      );
      const permId = (await permRes.json()).permission.id;

      const res = await request(
        "POST",
        `/auth/rbac/users/${regularUserId}/permissions`,
        { permissionId: permId },
        { Authorization: `Bearer ${adminToken}` }
      );
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.permissions.some((p: any) => p.key === "orders:read")).toBe(
        true
      );
    });

    it("returns 404 for unknown permission", async () => {
      const res = await request(
        "POST",
        `/auth/rbac/users/${regularUserId}/permissions`,
        { permissionId: "unknown-perm-id" },
        { Authorization: `Bearer ${adminToken}` }
      );
      expect(res.status).toBe(404);
    });
  });

  describe("DELETE /auth/rbac/users/:userId/permissions/:permissionId", () => {
    it("revokes a direct permission from a user", async () => {
      const permRes = await request(
        "POST",
        "/auth/rbac/permissions",
        { key: "orders:read", resource: "orders", action: "read" },
        { Authorization: `Bearer ${adminToken}` }
      );
      const permId = (await permRes.json()).permission.id;

      await request(
        "POST",
        `/auth/rbac/users/${regularUserId}/permissions`,
        { permissionId: permId },
        { Authorization: `Bearer ${adminToken}` }
      );

      const res = await request(
        "DELETE",
        `/auth/rbac/users/${regularUserId}/permissions/${permId}`,
        undefined,
        { Authorization: `Bearer ${adminToken}` }
      );
      expect(res.status).toBe(200);
    });
  });

  describe("GET /auth/rbac/users/:userId/permissions", () => {
    it("returns a user's direct permissions", async () => {
      const permRes = await request(
        "POST",
        "/auth/rbac/permissions",
        { key: "orders:read", resource: "orders", action: "read" },
        { Authorization: `Bearer ${adminToken}` }
      );
      const permId = (await permRes.json()).permission.id;

      await request(
        "POST",
        `/auth/rbac/users/${regularUserId}/permissions`,
        { permissionId: permId },
        { Authorization: `Bearer ${adminToken}` }
      );

      const res = await request(
        "GET",
        `/auth/rbac/users/${regularUserId}/permissions`,
        undefined,
        { Authorization: `Bearer ${adminToken}` }
      );
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.permissions.some((p: any) => p.key === "orders:read")).toBe(
        true
      );
    });
  });

  describe("DELETE /auth/rbac/users/:userId/roles/:roleId", () => {
    it("revokes a role from a user", async () => {
      const roleRes = await request(
        "POST",
        "/auth/rbac/roles",
        { name: "editor" },
        { Authorization: `Bearer ${adminToken}` }
      );
      const roleId = (await roleRes.json()).role.id;

      await request(
        "POST",
        `/auth/rbac/users/${regularUserId}/roles`,
        { roleId },
        { Authorization: `Bearer ${adminToken}` }
      );

      const res = await request(
        "DELETE",
        `/auth/rbac/users/${regularUserId}/roles/${roleId}`,
        undefined,
        { Authorization: `Bearer ${adminToken}` }
      );
      expect(res.status).toBe(200);
    });
  });

  describe("create role validation", () => {
    it("returns 400 when name is missing", async () => {
      const res = await request(
        "POST",
        "/auth/rbac/roles",
        {},
        { Authorization: `Bearer ${adminToken}` }
      );
      expect(res.status).toBe(400);
    });

    it("returns 400 when body is empty", async () => {
      const res = await request(
        "POST",
        "/auth/rbac/roles",
        undefined,
        { Authorization: `Bearer ${adminToken}` }
      );
      expect(res.status).toBe(400);
    });
  });

  describe("update role partial", () => {
    it("updates only name", async () => {
      const createRes = await request(
        "POST",
        "/auth/rbac/roles",
        { name: "editor", description: "Edit content" },
        { Authorization: `Bearer ${adminToken}` }
      );
      const roleId = (await createRes.json()).role.id;

      const res = await request(
        "PATCH",
        `/auth/rbac/roles/${roleId}`,
        { name: "super-editor" },
        { Authorization: `Bearer ${adminToken}` }
      );
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.role.name).toBe("super-editor");
      expect(body.role.description).toBe("Edit content");
    });

    it("updates only description", async () => {
      const createRes = await request(
        "POST",
        "/auth/rbac/roles",
        { name: "editor", description: "Edit content" },
        { Authorization: `Bearer ${adminToken}` }
      );
      const roleId = (await createRes.json()).role.id;

      const res = await request(
        "PATCH",
        `/auth/rbac/roles/${roleId}`,
        { description: "Extended edit" },
        { Authorization: `Bearer ${adminToken}` }
      );
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.role.name).toBe("editor");
      expect(body.role.description).toBe("Extended edit");
    });
  });

  describe("create permission validation", () => {
    it("returns 400 when key is missing", async () => {
      const res = await request(
        "POST",
        "/auth/rbac/permissions",
        { resource: "orders", action: "read" },
        { Authorization: `Bearer ${adminToken}` }
      );
      expect(res.status).toBe(400);
    });

    it("returns 400 when resource is missing", async () => {
      const res = await request(
        "POST",
        "/auth/rbac/permissions",
        { key: "orders:read", action: "read" },
        { Authorization: `Bearer ${adminToken}` }
      );
      expect(res.status).toBe(400);
    });

    it("returns 400 when action is missing", async () => {
      const res = await request(
        "POST",
        "/auth/rbac/permissions",
        { key: "orders:read", resource: "orders" },
        { Authorization: `Bearer ${adminToken}` }
      );
      expect(res.status).toBe(400);
    });
  });

  describe("assign role validation", () => {
    it("returns 400 when roleId is missing", async () => {
      const res = await request(
        "POST",
        `/auth/rbac/users/${regularUserId}/roles`,
        {},
        { Authorization: `Bearer ${adminToken}` }
      );
      expect(res.status).toBe(400);
    });
  });

  describe("grant permission validation", () => {
    it("returns 400 when permissionId is missing", async () => {
      const res = await request(
        "POST",
        `/auth/rbac/users/${regularUserId}/permissions`,
        {},
        { Authorization: `Bearer ${adminToken}` }
      );
      expect(res.status).toBe(400);
    });
  });
});
