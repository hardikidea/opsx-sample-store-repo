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

describe("RbacController", () => {
  let roleRepo: InMemoryRoleRepository;
  let permRepo: InMemoryPermissionRepository;
  let userRoleRepo: InMemoryUserRoleRepository;
  let userPermRepo: InMemoryUserPermissionRepository;
  let roleService: RoleService;
  let permissionService: PermissionService;
  let userRoleService: UserRoleService;
  let userPermissionService: UserPermissionService;
  let controller: RbacController;

  beforeEach(() => {
    roleRepo = new InMemoryRoleRepository();
    permRepo = new InMemoryPermissionRepository();
    userRoleRepo = new InMemoryUserRoleRepository();
    userPermRepo = new InMemoryUserPermissionRepository();
    roleService = new RoleService(roleRepo);
    permissionService = new PermissionService(permRepo);
    userRoleService = new UserRoleService(userRoleRepo, roleRepo);
    userPermissionService = new UserPermissionService(userPermRepo, permRepo);
    controller = new RbacController(
      roleService,
      permissionService,
      userRoleService,
      userPermissionService
    );
  });

  describe("createRole", () => {
    it("returns 400 when name is missing", async () => {
      const res = jsonRes();
      await controller.createRole(
        { body: { description: "x" } } as any,
        res
      );
      expect(res.statusCode).toBe(400);
      expect(res.body.error).toBe("name is required");
    });

    it("returns 201 on successful role creation", async () => {
      const res = jsonRes();
      await controller.createRole(
        { body: { name: "admin", description: "Full access" } } as any,
        res
      );
      expect(res.statusCode).toBe(201);
      expect(res.body.role.name).toBe("admin");
    });

    it("returns 409 on duplicate role", async () => {
      await roleService.createRole("admin", "Full access");
      const res = jsonRes();
      await controller.createRole(
        { body: { name: "admin", description: "Duplicate" } } as any,
        res
      );
      expect(res.statusCode).toBe(409);
      expect(res.body.error).toBe("role already exists");
    });
  });

  describe("listRoles", () => {
    it("returns 200 with roles list", async () => {
      await roleService.createRole("admin", "Full access");
      const res = jsonRes();
      await controller.listRoles({} as any, res);
      expect(res.statusCode).toBe(200);
      expect(Array.isArray(res.body.roles)).toBe(true);
    });
  });

  describe("createPermission", () => {
    it("returns 400 when key/resource/action missing", async () => {
      const res = jsonRes();
      await controller.createPermission(
        { body: { key: "orders:read" } } as any,
        res
      );
      expect(res.statusCode).toBe(400);
      expect(res.body.error).toBe("key, resource, and action are required");
    });

    it("returns 201 on successful permission creation", async () => {
      const res = jsonRes();
      await controller.createPermission(
        { body: { key: "orders:read", resource: "orders", action: "read" } } as any,
        res
      );
      expect(res.statusCode).toBe(201);
      expect(res.body.permission.key).toBe("orders:read");
    });
  });

  describe("assignRoleToUser", () => {
    it("returns 400 when roleId is missing", async () => {
      const res = jsonRes();
      await controller.assignRoleToUser(
        { params: { userId: "user-1" }, body: {} } as any,
        res
      );
      expect(res.statusCode).toBe(400);
      expect(res.body.error).toBe("roleId is required");
    });

    it("returns 200 on successful role assignment", async () => {
      await roleRepo.create("admin");
      const role = await roleRepo.findByName("admin");
      const res = jsonRes();
      await controller.assignRoleToUser(
        { params: { userId: "user-1" }, body: { roleId: role!.id } } as any,
        res
      );
      expect(res.statusCode).toBe(200);
    });

    it("returns 404 for unknown role", async () => {
      const res = jsonRes();
      await controller.assignRoleToUser(
        { params: { userId: "user-1" }, body: { roleId: "unknown-role-id" } } as any,
        res
      );
      expect(res.statusCode).toBe(404);
      expect(res.body.error).toBe("role not found");
    });
  });

  describe("grantPermissionToUser", () => {
    it("returns 400 when permissionId is missing", async () => {
      const res = jsonRes();
      await controller.grantPermissionToUser(
        { params: { userId: "user-1" }, body: {} } as any,
        res
      );
      expect(res.statusCode).toBe(400);
      expect(res.body.error).toBe("permissionId is required");
    });

    it("returns 404 for unknown permission", async () => {
      const res = jsonRes();
      await controller.grantPermissionToUser(
        { params: { userId: "user-1" }, body: { permissionId: "unknown-perm-id" } } as any,
        res
      );
      expect(res.statusCode).toBe(404);
      expect(res.body.error).toBe("permission not found");
    });
  });
});
