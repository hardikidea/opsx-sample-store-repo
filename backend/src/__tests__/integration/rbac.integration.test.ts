import { describe, it, expect, beforeEach, afterEach } from "vitest";
import request from "supertest";
import {
  buildAuthApp,
  seedUsersAndTokens,
  type TestApp,
} from "./test-app.js";

describe("RBAC routes (supertest integration)", () => {
  let app: TestApp["app"];
  let adminToken: string;
  let regularToken: string;
  let regularUserId: string;

  beforeEach(async () => {
    const { app: builtApp, userService, tokenService } = buildAuthApp();
    app = builtApp;
    const tokens = await seedUsersAndTokens(userService, tokenService);
    adminToken = tokens.adminToken;
    regularToken = tokens.regularToken;
    regularUserId = tokens.regularUserId;
  });

  afterEach(() => {
    // supertest binds to the express app directly; no server to close.
  });

  describe("POST /auth/rbac/roles", () => {
    it("creates a role with name and description and returns 201", async () => {
      const res = await request(app)
        .post("/auth/rbac/roles")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ name: "editor", description: "Edit content" });

      expect(res.status).toBe(201);
      expect(res.body.role.name).toBe("editor");
      expect(res.body.role.description).toBe("Edit content");
      expect(res.body.role.id).toBeDefined();
    });

    it("returns 409 for a duplicate role name", async () => {
      await request(app)
        .post("/auth/rbac/roles")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ name: "editor", description: "Edit content" });

      const res = await request(app)
        .post("/auth/rbac/roles")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ name: "editor", description: "Duplicate" });

      expect(res.status).toBe(409);
    });

    it("rejects unauthenticated requests with 401", async () => {
      const res = await request(app)
        .post("/auth/rbac/roles")
        .send({ name: "editor" });

      expect(res.status).toBe(401);
    });

    it("returns 400 when role name is missing", async () => {
      const res = await request(app)
        .post("/auth/rbac/roles")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ description: "no name" });

      expect(res.status).toBe(400);
      expect(res.body.error).toBeDefined();
    });

    it("rejects non-admin users with 403", async () => {
      const res = await request(app)
        .post("/auth/rbac/roles")
        .set("Authorization", `Bearer ${regularToken}`)
        .send({ name: "editor" });

      expect(res.status).toBe(403);
    });
  });

  describe("GET /auth/rbac/roles", () => {
    it("lists all roles and returns 200", async () => {
      await request(app)
        .post("/auth/rbac/roles")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ name: "editor", description: "Edit content" });

      const res = await request(app)
        .get("/auth/rbac/roles")
        .set("Authorization", `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.roles)).toBe(true);
      expect(res.body.roles.length).toBeGreaterThanOrEqual(1);
    });

    it("rejects missing token with 401", async () => {
      const res = await request(app).get("/auth/rbac/roles");

      expect(res.status).toBe(401);
    });
  });

  describe("GET /auth/rbac/roles/:id", () => {
    it("returns a single role and returns 200", async () => {
      const createRes = await request(app)
        .post("/auth/rbac/roles")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ name: "viewer", description: "Read only" });
      const roleId = createRes.body.role.id;

      const res = await request(app)
        .get(`/auth/rbac/roles/${roleId}`)
        .set("Authorization", `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.role.name).toBe("viewer");
    });

    it("returns 400 validation error for non-uuid id", async () => {
      const res = await request(app)
        .get("/auth/rbac/roles/not-a-uuid")
        .set("Authorization", `Bearer ${adminToken}`);

      expect(res.status).toBe(400);
      expect(res.body.error).toBe("validation failed");
    });

    it("returns 404 for an unknown role id", async () => {
      const res = await request(app)
        .get("/auth/rbac/roles/00000000-0000-0000-0000-000000000000")
        .set("Authorization", `Bearer ${adminToken}`);

      expect(res.status).toBe(404);
    });
  });

  describe("PATCH /auth/rbac/roles/:id", () => {
    it("updates a role's name and description and returns 200", async () => {
      const createRes = await request(app)
        .post("/auth/rbac/roles")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ name: "editor", description: "Edit content" });
      const roleId = createRes.body.role.id;

      const res = await request(app)
        .patch(`/auth/rbac/roles/${roleId}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ name: "super-editor", description: "Extended edit" });

      expect(res.status).toBe(200);
      expect(res.body.role.name).toBe("super-editor");
      expect(res.body.role.description).toBe("Extended edit");
    });

    it("returns 400 validation error for unknown role id", async () => {
      const res = await request(app)
        .patch("/auth/rbac/roles/unknown-id")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ name: "new" });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe("validation failed");
    });
  });

  describe("DELETE /auth/rbac/roles/:id", () => {
    it("deletes a role and returns 200", async () => {
      const createRes = await request(app)
        .post("/auth/rbac/roles")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ name: "temp-role" });
      const roleId = createRes.body.role.id;

      const res = await request(app)
        .delete(`/auth/rbac/roles/${roleId}`)
        .set("Authorization", `Bearer ${adminToken}`);

      expect(res.status).toBe(200);

      const getRes = await request(app)
        .get(`/auth/rbac/roles/${roleId}`)
        .set("Authorization", `Bearer ${adminToken}`);
      expect(getRes.status).toBe(404);
    });

    it("returns 400 validation error for unknown role id", async () => {
      const res = await request(app)
        .delete("/auth/rbac/roles/unknown-id")
        .set("Authorization", `Bearer ${adminToken}`);

      expect(res.status).toBe(400);
      expect(res.body.error).toBe("validation failed");
    });
  });

  describe("POST /auth/rbac/permissions", () => {
    it("creates a permission and returns 201", async () => {
      const res = await request(app)
        .post("/auth/rbac/permissions")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ key: "orders:read", resource: "orders", action: "read" });

      expect(res.status).toBe(201);
      expect(res.body.permission.key).toBe("orders:read");
    });

    it("returns 409 for a duplicate permission key", async () => {
      await request(app)
        .post("/auth/rbac/permissions")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ key: "orders:read", resource: "orders", action: "read" });

      const res = await request(app)
        .post("/auth/rbac/permissions")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ key: "orders:read", resource: "orders", action: "read" });

      expect(res.status).toBe(409);
    });

    it("returns 400 when permission key/resource/action is missing", async () => {
      const res = await request(app)
        .post("/auth/rbac/permissions")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ key: "orders:read" });

      expect(res.status).toBe(400);
    });

    it("rejects non-admin users with 403", async () => {
      const res = await request(app)
        .post("/auth/rbac/permissions")
        .set("Authorization", `Bearer ${regularToken}`)
        .send({ key: "orders:read", resource: "orders", action: "read" });

      expect(res.status).toBe(403);
    });
  });

  describe("GET /auth/rbac/permissions", () => {
    it("lists all permissions and returns 200", async () => {
      await request(app)
        .post("/auth/rbac/permissions")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ key: "orders:read", resource: "orders", action: "read" });

      const res = await request(app)
        .get("/auth/rbac/permissions")
        .set("Authorization", `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.permissions)).toBe(true);
      expect(res.body.permissions.length).toBeGreaterThanOrEqual(1);
    });
  });

  describe("POST /auth/rbac/users/:userId/roles", () => {
    it("assigns a role to a user and returns 200", async () => {
      await request(app)
        .post("/auth/rbac/roles")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ name: "editor" });
      const rolesRes = await request(app)
        .get("/auth/rbac/roles")
        .set("Authorization", `Bearer ${adminToken}`);
      const roles = rolesRes.body.roles;
      const editorRole = roles.find((r: { name: string }) => r.name === "editor");

      const res = await request(app)
        .post(`/auth/rbac/users/${regularUserId}/roles`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ roleId: editorRole.id });

      expect(res.status).toBe(200);
      expect(
        res.body.roles.some((r: { name: string }) => r.name === "editor")
      ).toBe(true);
    });

    it("returns 404 for an unknown role", async () => {
      const res = await request(app)
        .post(`/auth/rbac/users/${regularUserId}/roles`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ roleId: "unknown-role-id" });

      expect(res.status).toBe(404);
    });

    it("rejects unauthenticated requests with 401", async () => {
      const res = await request(app)
        .post(`/auth/rbac/users/${regularUserId}/roles`)
        .send({ roleId: "role-1" });

      expect(res.status).toBe(401);
    });

    it("returns 400 when roleId is missing", async () => {
      const res = await request(app)
        .post(`/auth/rbac/users/${regularUserId}/roles`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({});

      expect(res.status).toBe(400);
    });
  });

  describe("DELETE /auth/rbac/users/:userId/roles/:roleId", () => {
    it("revokes a role from a user and returns 200", async () => {
      const roleRes = await request(app)
        .post("/auth/rbac/roles")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ name: "editor" });
      const roleId = roleRes.body.role.id;

      await request(app)
        .post(`/auth/rbac/users/${regularUserId}/roles`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ roleId });

      const res = await request(app)
        .delete(`/auth/rbac/users/${regularUserId}/roles/${roleId}`)
        .set("Authorization", `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
    });
  });

  describe("GET /auth/rbac/users/:userId/roles", () => {
    it("returns a user's roles and returns 200", async () => {
      const roleRes = await request(app)
        .post("/auth/rbac/roles")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ name: "editor" });
      const roleId = roleRes.body.role.id;

      await request(app)
        .post(`/auth/rbac/users/${regularUserId}/roles`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ roleId });

      const res = await request(app)
        .get(`/auth/rbac/users/${regularUserId}/roles`)
        .set("Authorization", `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.roles)).toBe(true);
    });
  });

  describe("POST /auth/rbac/users/:userId/permissions", () => {
    it("grants a direct permission to a user and returns 200", async () => {
      const permRes = await request(app)
        .post("/auth/rbac/permissions")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ key: "orders:read", resource: "orders", action: "read" });
      const permId = permRes.body.permission.id;

      const res = await request(app)
        .post(`/auth/rbac/users/${regularUserId}/permissions`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ permissionId: permId });

      expect(res.status).toBe(200);
      expect(
        res.body.permissions.some((p: { key: string }) => p.key === "orders:read")
      ).toBe(true);
    });

    it("returns 404 for an unknown permission", async () => {
      const res = await request(app)
        .post(`/auth/rbac/users/${regularUserId}/permissions`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ permissionId: "unknown-perm-id" });

      expect(res.status).toBe(404);
    });

    it("returns 400 when permissionId is missing", async () => {
      const res = await request(app)
        .post(`/auth/rbac/users/${regularUserId}/permissions`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({});

      expect(res.status).toBe(400);
    });
  });

  describe("DELETE /auth/rbac/users/:userId/permissions/:permissionId", () => {
    it("revokes a direct permission from a user and returns 200", async () => {
      const permRes = await request(app)
        .post("/auth/rbac/permissions")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ key: "orders:read", resource: "orders", action: "read" });
      const permId = permRes.body.permission.id;

      await request(app)
        .post(`/auth/rbac/users/${regularUserId}/permissions`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ permissionId: permId });

      const res = await request(app)
        .delete(
          `/auth/rbac/users/${regularUserId}/permissions/${permId}`
        )
        .set("Authorization", `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
    });
  });

  describe("GET /auth/rbac/users/:userId/permissions", () => {
    it("returns a user's direct permissions and returns 200", async () => {
      const permRes = await request(app)
        .post("/auth/rbac/permissions")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ key: "orders:read", resource: "orders", action: "read" });
      const permId = permRes.body.permission.id;

      await request(app)
        .post(`/auth/rbac/users/${regularUserId}/permissions`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ permissionId: permId });

      const res = await request(app)
        .get(`/auth/rbac/users/${regularUserId}/permissions`)
        .set("Authorization", `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(
        res.body.permissions.some((p: { key: string }) => p.key === "orders:read")
      ).toBe(true);
    });
  });
});
