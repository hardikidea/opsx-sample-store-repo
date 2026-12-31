import { describe, it, expect, beforeEach } from "vitest";
import { PermissionResolverService } from "../services/permission-resolver.service.js";
import { InMemoryRoleRepository } from "./in-memory-role.repository.js";
import { InMemoryPermissionRepository } from "./in-memory-permission.repository.js";
import { InMemoryUserRoleRepository } from "./in-memory-user-role.repository.js";
import { InMemoryRolePermissionRepository } from "./in-memory-role-permission.repository.js";
import { InMemoryUserPermissionRepository } from "./in-memory-user-permission.repository.js";

describe("permission resolver service (roles + direct perms aggregation)", () => {
  let roleRepo: InMemoryRoleRepository;
  let permRepo: InMemoryPermissionRepository;
  let userRoleRepo: InMemoryUserRoleRepository;
  let rolePermRepo: InMemoryRolePermissionRepository;
  let userPermRepo: InMemoryUserPermissionRepository;
  let resolver: PermissionResolverService;

  let roleAdminId: string;
  let roleEditorId: string;
  let roleViewerId: string;
  let permOrdersReadId: string;
  let permUsersReadId: string;

  beforeEach(async () => {
    roleRepo = new InMemoryRoleRepository();
    permRepo = new InMemoryPermissionRepository();
    userRoleRepo = new InMemoryUserRoleRepository();
    rolePermRepo = new InMemoryRolePermissionRepository();
    userPermRepo = new InMemoryUserPermissionRepository();
    resolver = new PermissionResolverService(
      roleRepo,
      permRepo,
      userRoleRepo,
      rolePermRepo,
      userPermRepo,
    );

    const adminRole = await roleRepo.create("admin");
    const editorRole = await roleRepo.create("editor");
    const viewerRole = await roleRepo.create("viewer");
    roleAdminId = adminRole.id;
    roleEditorId = editorRole.id;
    roleViewerId = viewerRole.id;

    const pr1 = await permRepo.create("orders:read", "orders", "read");
    await permRepo.create("orders:write", "orders", "write");
    const pr3 = await permRepo.create("users:read", "users", "read");
    await permRepo.create("admin:*", "admin", "*");
    permOrdersReadId = pr1.id;
    permUsersReadId = pr3.id;
  });

  it("resolves roles for a user with multiple roles", async () => {
    await userRoleRepo.assign("user-1", roleAdminId);
    await userRoleRepo.assign("user-1", roleEditorId);
    const result = await resolver.resolveForUser("user-1");
    expect(result.roles).toContain("admin");
    expect(result.roles).toContain("editor");
    expect(result.roles).not.toContain("viewer");
  });

  it("resolves permissions aggregated from all roles", async () => {
    await userRoleRepo.assign("user-1", roleAdminId);
    await rolePermRepo.assign(roleAdminId, permOrdersReadId);
    await rolePermRepo.assign(roleAdminId, permUsersReadId);
    const result = await resolver.resolveForUser("user-1");
    expect(result.permissions).toContain("orders:read");
    expect(result.permissions).toContain("users:read");
  });

  it("resolves direct user permissions in addition to role permissions", async () => {
    await userRoleRepo.assign("user-1", roleViewerId);
    await userPermRepo.grant("user-1", permUsersReadId);
    const result = await resolver.resolveForUser("user-1");
    expect(result.permissions).toContain("users:read");
  });

  it("deduplicates permissions across roles and direct grants", async () => {
    await userRoleRepo.assign("user-1", roleAdminId);
    await rolePermRepo.assign(roleAdminId, permOrdersReadId);
    await userPermRepo.grant("user-1", permOrdersReadId);
    const result = await resolver.resolveForUser("user-1");
    const count = result.permissions.filter((p) => p === "orders:read").length;
    expect(count).toBe(1);
  });

  it("returns empty roles and permissions for a user with none", async () => {
    const result = await resolver.resolveForUser("user-999");
    expect(result.roles).toEqual([]);
    expect(result.permissions).toEqual([]);
  });
});
