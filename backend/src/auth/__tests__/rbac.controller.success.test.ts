import { describe, it, expect, beforeEach } from "vitest";
import { RbacController } from "../controllers/rbac.controller.js";
import { RoleService } from "../services/role.service.js";
import { PermissionService } from "../services/permission.service.js";
import { UserRoleService } from "../services/user-role.service.js";
import { UserPermissionService } from "../services/user-permission.service.js";
import { InMemoryRoleRepository } from "./in-memory-role.repository.js";
import { InMemoryPermissionRepository } from "./in-memory-permission.repository.js";
import { InMemoryUserRoleRepository } from "./in-memory-user-role.repository.js";
import { InMemoryUserPermissionRepository } from "./in-memory-user-permission.repository.js";

function jsonRes() {
  let statusCode = 200;
  let body: any = null;
  return {
    status(code: number) {
      statusCode = code;
      return this;
    },
    json(payload: any) {
      body = payload;
      return this;
    },
    get statusCode() {
      return statusCode;
    },
    get body() {
      return body;
    },
  } as any;
}

describe("RbacController unit (success paths)", () => {
  let roleRepo: InMemoryRoleRepository;
  let permRepo: InMemoryPermissionRepository;
  let userRoleRepo: InMemoryUserRoleRepository;
  let userPermRepo: InMemoryUserPermissionRepository;
  let controller: RbacController;

  beforeEach(() => {
    roleRepo = new InMemoryRoleRepository();
    permRepo = new InMemoryPermissionRepository();
    userRoleRepo = new InMemoryUserRoleRepository();
    userPermRepo = new InMemoryUserPermissionRepository();
    controller = new RbacController(
      new RoleService(roleRepo),
      new PermissionService(permRepo),
      new UserRoleService(userRoleRepo, roleRepo),
      new UserPermissionService(userPermRepo, permRepo)
    );
  });

  it("createRole returns 201", async () => {
    const req: any = { body: { name: "editor", description: "Edit" } };
    const res = jsonRes();
    await controller.createRole(req, res);
    expect(res.statusCode).toBe(201);
    expect(res.body.role.name).toBe("editor");
  });

  it("listRoles returns 200", async () => {
    const req: any = {};
    const res = jsonRes();
    await controller.listRoles(req, res);
    expect(res.statusCode).toBe(200);
  });

  it("getRole returns 200 when found", async () => {
    const role = await roleRepo.create("editor");
    const req: any = { params: { id: role.id } };
    const res = jsonRes();
    await controller.getRole(req, res);
    expect(res.statusCode).toBe(200);
    expect(res.body.role.name).toBe("editor");
  });

  it("updateRole returns 200", async () => {
    const role = await roleRepo.create("editor");
    const req: any = { params: { id: role.id }, body: { description: "Updated" } };
    const res = jsonRes();
    await controller.updateRole(req, res);
    expect(res.statusCode).toBe(200);
    expect(res.body.role.description).toBe("Updated");
  });

  it("deleteRole returns 200", async () => {
    const role = await roleRepo.create("temp");
    const req: any = { params: { id: role.id } };
    const res = jsonRes();
    await controller.deleteRole(req, res);
    expect(res.statusCode).toBe(200);
    expect(res.body.ok).toBe(true);
  });

  it("createPermission returns 201", async () => {
    const req: any = { body: { key: "orders:read", resource: "orders", action: "read" } };
    const res = jsonRes();
    await controller.createPermission(req, res);
    expect(res.statusCode).toBe(201);
    expect(res.body.permission.key).toBe("orders:read");
  });

  it("listPermissions returns 200", async () => {
    const req: any = {};
    const res = jsonRes();
    await controller.listPermissions(req, res);
    expect(res.statusCode).toBe(200);
  });

  it("assignRoleToUser returns 200", async () => {
    const role = await roleRepo.create("editor");
    const req: any = { params: { userId: "user-1" }, body: { roleId: role.id } };
    const res = jsonRes();
    await controller.assignRoleToUser(req, res);
    expect(res.statusCode).toBe(200);
  });

  it("revokeRoleFromUser returns 200", async () => {
    const role = await roleRepo.create("editor");
    await userRoleRepo.assign("user-1", role.id);
    const req: any = { params: { userId: "user-1", roleId: role.id } };
    const res = jsonRes();
    await controller.revokeRoleFromUser(req, res);
    expect(res.statusCode).toBe(200);
    expect(res.body.ok).toBe(true);
  });

  it("getUserRoles returns 200", async () => {
    const role = await roleRepo.create("editor");
    await userRoleRepo.assign("user-1", role.id);
    const req: any = { params: { userId: "user-1" } };
    const res = jsonRes();
    await controller.getUserRoles(req, res);
    expect(res.statusCode).toBe(200);
    expect(res.body.roles[0].name).toBe("editor");
  });

  it("grantPermissionToUser returns 200", async () => {
    const perm = await permRepo.create("orders:read", "orders", "read");
    const req: any = { params: { userId: "user-1" }, body: { permissionId: perm.id } };
    const res = jsonRes();
    await controller.grantPermissionToUser(req, res);
    expect(res.statusCode).toBe(200);
  });

  it("revokePermissionFromUser returns 200", async () => {
    const perm = await permRepo.create("orders:read", "orders", "read");
    await userPermRepo.grant("user-1", perm.id);
    const req: any = { params: { userId: "user-1", permissionId: perm.id } };
    const res = jsonRes();
    await controller.revokePermissionFromUser(req, res);
    expect(res.statusCode).toBe(200);
    expect(res.body.ok).toBe(true);
  });

  it("getUserPermissions returns 200", async () => {
    const perm = await permRepo.create("orders:read", "orders", "read");
    await userPermRepo.grant("user-1", perm.id);
    const req: any = { params: { userId: "user-1" } };
    const res = jsonRes();
    await controller.getUserPermissions(req, res);
    expect(res.statusCode).toBe(200);
    expect(res.body.permissions[0].key).toBe("orders:read");
  });
});
