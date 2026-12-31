import { describe, it, expect, beforeEach } from "vitest";
import { UserRoleService } from "../services/user-role.service.js";
import { InMemoryUserRoleRepository } from "./in-memory-user-role.repository.js";
import { InMemoryRoleRepository } from "./in-memory-role.repository.js";

describe("user-role service (assign/revoke roles on users)", () => {
  let userRoleRepo: InMemoryUserRoleRepository;
  let roleRepo: InMemoryRoleRepository;
  let service: UserRoleService;

  beforeEach(() => {
    userRoleRepo = new InMemoryUserRoleRepository();
    roleRepo = new InMemoryRoleRepository();
    service = new UserRoleService(userRoleRepo, roleRepo);
  });

  it("assigns a role to a user", async () => {
    await roleRepo.create("admin");
    const role = await roleRepo.findByName("admin");
    await service.assignRole("user-1", role!.id);
    const roles = await service.getUserRoles("user-1");
    expect(roles).toHaveLength(1);
    expect(roles[0]!.name).toBe("admin");
  });

  it("rejects assigning an unknown role", async () => {
    await expect(service.assignRole("user-1", "unknown-role-id")).rejects.toThrow(
      "role not found",
    );
  });

  it("does not double-assign the same role", async () => {
    await roleRepo.create("admin");
    const role = await roleRepo.findByName("admin");
    await service.assignRole("user-1", role!.id);
    await service.assignRole("user-1", role!.id);
    const roles = await service.getUserRoles("user-1");
    expect(roles).toHaveLength(1);
  });

  it("revokes a role from a user", async () => {
    await roleRepo.create("admin");
    const role = await roleRepo.findByName("admin");
    await service.assignRole("user-1", role!.id);
    await service.revokeRole("user-1", role!.id);
    const roles = await service.getUserRoles("user-1");
    expect(roles).toHaveLength(0);
  });

  it("supports multiple users holding the same role", async () => {
    await roleRepo.create("admin");
    const role = await roleRepo.findByName("admin");
    await service.assignRole("user-1", role!.id);
    await service.assignRole("user-2", role!.id);
    expect(await service.getUserRoles("user-1")).toHaveLength(1);
    expect(await service.getUserRoles("user-2")).toHaveLength(1);
  });
});
