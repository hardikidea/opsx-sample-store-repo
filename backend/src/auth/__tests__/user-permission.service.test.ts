import { describe, it, expect, beforeEach } from "vitest";
import { UserPermissionService } from "../services/user-permission.service.js";
import { InMemoryUserPermissionRepository } from "./in-memory-user-permission.repository.js";
import { InMemoryPermissionRepository } from "./in-memory-permission.repository.js";

describe("user-permission service (grant/revoke direct permissions)", () => {
  let userPermRepo: InMemoryUserPermissionRepository;
  let permRepo: InMemoryPermissionRepository;
  let service: UserPermissionService;

  beforeEach(() => {
    userPermRepo = new InMemoryUserPermissionRepository();
    permRepo = new InMemoryPermissionRepository();
    service = new UserPermissionService(userPermRepo, permRepo);
  });

  it("grants a direct permission to a user", async () => {
    await permRepo.create("orders:read", "orders", "read");
    const perm = await permRepo.findByKey("orders:read");
    await service.grantPermission("user-1", perm!.id);
    const perms = await service.getUserPermissions("user-1");
    expect(perms).toHaveLength(1);
    expect(perms[0]!.key).toBe("orders:read");
  });

  it("rejects granting an unknown permission", async () => {
    await expect(
      service.grantPermission("user-1", "unknown-perm-id"),
    ).rejects.toThrow("permission not found");
  });

  it("does not double-grant the same permission", async () => {
    await permRepo.create("orders:read", "orders", "read");
    const perm = await permRepo.findByKey("orders:read");
    await service.grantPermission("user-1", perm!.id);
    await service.grantPermission("user-1", perm!.id);
    const perms = await service.getUserPermissions("user-1");
    expect(perms).toHaveLength(1);
  });

  it("revokes a direct permission from a user", async () => {
    await permRepo.create("orders:read", "orders", "read");
    const perm = await permRepo.findByKey("orders:read");
    await service.grantPermission("user-1", perm!.id);
    await service.revokePermission("user-1", perm!.id);
    const perms = await service.getUserPermissions("user-1");
    expect(perms).toHaveLength(0);
  });
});
