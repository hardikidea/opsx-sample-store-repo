import { describe, it, expect, beforeEach } from "vitest";
import { PermissionRepository } from "../repositories/permission.repository.js";
import { PermissionService } from "../services/permission.service.js";
import { InMemoryPermissionRepository } from "./in-memory-permission.repository.js";

describe("permission service (RBAC CRUD)", () => {
  let repo: PermissionRepository;
  let service: PermissionService;

  beforeEach(() => {
    repo = new InMemoryPermissionRepository();
    service = new PermissionService(repo);
  });

  it("creates a permission with key, resource, action", async () => {
    const perm = await service.createPermission("orders:read", "orders", "read");
    expect(perm.id).toBeDefined();
    expect(perm.key).toBe("orders:read");
    expect(perm.resource).toBe("orders");
    expect(perm.action).toBe("read");
  });

  it("creates a wildcard permission", async () => {
    const perm = await service.createPermission("admin:*", "admin", "*");
    expect(perm.key).toBe("admin:*");
  });

  it("creates a resource-scoped permission", async () => {
    const perm = await service.createPermission(
      "orders:read:order-123",
      "orders",
      "read",
      "order-123",
    );
    expect(perm.key).toBe("orders:read:order-123");
    expect(perm.scope).toBe("order-123");
  });

  it("rejects a duplicate permission key", async () => {
    await service.createPermission("orders:read", "orders", "read");
    await expect(
      service.createPermission("orders:read", "orders", "read"),
    ).rejects.toThrow("permission already exists");
  });

  it("finds a permission by id", async () => {
    const created = await service.createPermission("users:write", "users", "write");
    const found = await service.findPermissionById(created.id);
    expect(found).not.toBeNull();
    expect(found?.key).toBe("users:write");
  });

  it("returns null for unknown permission id", async () => {
    const found = await service.findPermissionById("unknown-id");
    expect(found).toBeNull();
  });

  it("finds a permission by key", async () => {
    await service.createPermission("orders:read", "orders", "read");
    const found = await service.findPermissionByKey("orders:read");
    expect(found).not.toBeNull();
    expect(found?.action).toBe("read");
  });

  it("lists all permissions", async () => {
    await service.createPermission("orders:read", "orders", "read");
    await service.createPermission("orders:write", "orders", "write");
    const perms = await service.listPermissions();
    expect(perms.length).toBe(2);
  });

  it("updates a permission", async () => {
    const created = await service.createPermission("orders:read", "orders", "read");
    const updated = await service.updatePermission(created.id, {
      description: "Read orders",
    });
    expect(updated.description).toBe("Read orders");
  });

  it("deletes a permission", async () => {
    const created = await service.createPermission("temp", "temp", "read");
    await service.deletePermission(created.id);
    const found = await service.findPermissionById(created.id);
    expect(found).toBeNull();
  });

  it("updates only description when key is unchanged", async () => {
    const created = await service.createPermission("orders:read", "orders", "read");
    const updated = await service.updatePermission(created.id, {
      description: "Read orders v2",
    });
    expect(updated.key).toBe("orders:read");
    expect(updated.description).toBe("Read orders v2");
  });

  it("throws when updating a permission to a duplicate key", async () => {
    await service.createPermission("orders:read", "orders", "read");
    await service.createPermission("users:write", "users", "write");
    await expect(
      service.updatePermission(
        (await service.findPermissionByKey("users:write"))!.id,
        { key: "orders:read" },
      ),
    ).rejects.toThrow("permission already exists");
  });

  it("throws when updating an unknown permission", async () => {
    await expect(
      service.updatePermission("unknown-id", { key: "new:perm" }),
    ).rejects.toThrow("permission not found");
  });

  it("throws when updating a permission key to an existing permission", async () => {
    const existing = await service.createPermission("orders:read", "orders", "read");
    const other = await service.createPermission("users:write", "users", "write");
    await expect(
      service.updatePermission(other.id, { key: "orders:read" }),
    ).rejects.toThrow("permission already exists");
  });

  it("updates with the same key succeeds (no duplicate)", async () => {
    const created = await service.createPermission("orders:read", "orders", "read");
    const updated = await service.updatePermission(created.id, {
      key: "orders:read",
    });
    expect(updated.key).toBe("orders:read");
  });

  it("throws when deleting an unknown permission", async () => {
    await expect(service.deletePermission("unknown-id")).rejects.toThrow(
      "permission not found",
    );
  });

  it("updates permission key", async () => {
    const created = await service.createPermission("orders:read", "orders", "read");
    const updated = await service.updatePermission(created.id, {
      key: "orders:write",
    });
    expect(updated.key).toBe("orders:write");
    expect(updated.resource).toBe("orders");
    expect(updated.action).toBe("read");
  });

  it("updates permission resource and action", async () => {
    const created = await service.createPermission("orders:read", "orders", "read");
    const updated = await service.updatePermission(created.id, {
      resource: "users",
      action: "write",
    });
    expect(updated.key).toBe("orders:read");
    expect(updated.resource).toBe("users");
    expect(updated.action).toBe("write");
  });
});
