import { describe, it, expect, beforeEach } from "vitest";
import { RoleRepository } from "../repositories/role.repository.js";
import { RoleService } from "../services/role.service.js";
import { InMemoryRoleRepository } from "./in-memory-role.repository.js";

describe("role service (RBAC CRUD)", () => {
  let repo: RoleRepository;
  let service: RoleService;

  beforeEach(() => {
    repo = new InMemoryRoleRepository();
    service = new RoleService(repo);
  });

  it("creates a role with name and description", async () => {
    const role = await service.createRole("admin", "Full access");
    expect(role.id).toBeDefined();
    expect(role.name).toBe("admin");
    expect(role.description).toBe("Full access");
  });

  it("rejects a duplicate role name", async () => {
    await service.createRole("admin", "Full access");
    await expect(service.createRole("admin", "Duplicate")).rejects.toThrow(
      "role already exists",
    );
  });

  it("finds a role by id", async () => {
    const created = await service.createRole("editor", "Edit content");
    const found = await service.findRoleById(created.id);
    expect(found).not.toBeNull();
    expect(found?.name).toBe("editor");
  });

  it("returns null for unknown role id", async () => {
    const found = await service.findRoleById("unknown-id");
    expect(found).toBeNull();
  });

  it("finds a role by name", async () => {
    await service.createRole("viewer", "Read only");
    const found = await service.findRoleByName("viewer");
    expect(found).not.toBeNull();
    expect(found?.description).toBe("Read only");
  });

  it("lists all roles", async () => {
    await service.createRole("admin", "Full access");
    await service.createRole("user", "Standard user");
    const roles = await service.listRoles();
    expect(roles.length).toBe(2);
  });

  it("updates a role", async () => {
    const created = await service.createRole("editor", "Edit content");
    const updated = await service.updateRole(created.id, {
      name: "super-editor",
      description: "Extended edit",
    });
    expect(updated.name).toBe("super-editor");
    expect(updated.description).toBe("Extended edit");
  });

  it("updates only description when name is unchanged", async () => {
    const created = await service.createRole("admin", "Full access");
    const updated = await service.updateRole(created.id, {
      description: "Even fuller access",
    });
    expect(updated.name).toBe("admin");
    expect(updated.description).toBe("Even fuller access");
  });

  it("throws when updating a role to a duplicate name", async () => {
    await service.createRole("admin", "Full access");
    await service.createRole("editor", "Edit content");
    await expect(
      service.updateRole(
        (await service.findRoleByName("editor"))!.id,
        { name: "admin" },
      ),
    ).rejects.toThrow("role already exists");
  });

  it("throws when updating an unknown role", async () => {
    await expect(
      service.updateRole("unknown-id", { name: "new" }),
    ).rejects.toThrow("role not found");
  });

  it("throws when updating a role name to an existing role", async () => {
    const editor = await service.createRole("editor", "Edit content");
    const other = await service.createRole("other", "Other");
    await expect(
      service.updateRole(other.id, { name: editor.name }),
    ).rejects.toThrow("role already exists");
  });

  it("updates with the same name succeeds (no duplicate)", async () => {
    const created = await service.createRole("admin", "Full access");
    const updated = await service.updateRole(created.id, { name: "admin" });
    expect(updated.name).toBe("admin");
  });

  it("throws when deleting an unknown role", async () => {
    await expect(service.deleteRole("unknown-id")).rejects.toThrow(
      "role not found",
    );
  });

  it("deletes a role", async () => {
    const created = await service.createRole("temp", "Temporary");
    await service.deleteRole(created.id);
    const found = await service.findRoleById(created.id);
    expect(found).toBeNull();
  });
});
