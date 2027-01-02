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
import { AuditEmitter, type AuditEvent } from "../../audit/audit-emitter.js";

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

describe("RbacController audit events", () => {
  let events: AuditEvent[];
  let emitter: AuditEmitter;
  let controller: RbacController;
  let roleRepo: InMemoryRoleRepository;
  let permRepo: InMemoryPermissionRepository;
  let userRoleRepo: InMemoryUserRoleRepository;
  let userPermRepo: InMemoryUserPermissionRepository;

  function emittedEvent(event: string): AuditEvent | undefined {
    return events.find((e) => e.event === event);
  }

  async function buildController(): Promise<void> {
    events = [];
    emitter = AuditEmitter.createNull({ events });
    roleRepo = new InMemoryRoleRepository();
    permRepo = new InMemoryPermissionRepository();
    userRoleRepo = new InMemoryUserRoleRepository();
    userPermRepo = new InMemoryUserPermissionRepository();
    const roleService = new RoleService(roleRepo);
    const permissionService = new PermissionService(permRepo);
    const userRoleService = new UserRoleService(userRoleRepo, roleRepo);
    const userPermissionService = new UserPermissionService(userPermRepo, permRepo);
    controller = new RbacController(
      roleService,
      permissionService,
      userRoleService,
      userPermissionService,
      emitter
    );
  }

  beforeEach(async () => {
    await buildController();
  });

  it("createRole success emits rbac.role.create", async () => {
    const req: any = {
      body: { name: "admin", description: "Full access" },
      user: { sub: "admin-1", roles: ["admin"], permissions: [] },
    };
    const res = jsonRes();
    await controller.createRole(req, res);
    expect(res.statusCode).toBe(201);
    const emitted = emittedEvent("rbac.role.create");
    expect(emitted).toBeDefined();
    expect(emitted!.outcome).toBe("success");
    expect(emitted!.actorId).toBe("admin-1");
  });

  it("createRole duplicate emits rbac.role.create with failure outcome", async () => {
    await roleRepo.create("admin");
    const req: any = { body: { name: "admin" } };
    const res = jsonRes();
    await controller.createRole(req, res);
    expect(res.statusCode).toBe(409);
    const emitted = emittedEvent("rbac.role.create");
    expect(emitted).toBeDefined();
    expect(emitted!.outcome).toBe("failure");
  });

  it("updateRole success emits rbac.role.update", async () => {
    await roleRepo.create("admin");
    const role = await roleRepo.findByName("admin");
    const req: any = { params: { id: role!.id }, body: { name: "operator" } };
    const res = jsonRes();
    await controller.updateRole(req, res);
    expect(res.statusCode).toBe(200);
    const emitted = emittedEvent("rbac.role.update");
    expect(emitted).toBeDefined();
    expect(emitted!.outcome).toBe("success");
  });

  it("updateRole not found emits rbac.role.update with failure outcome", async () => {
    const req: any = { params: { id: "unknown-role" }, body: { name: "x" } };
    const res = jsonRes();
    await controller.updateRole(req, res);
    expect(res.statusCode).toBe(404);
    const emitted = emittedEvent("rbac.role.update");
    expect(emitted).toBeDefined();
    expect(emitted!.outcome).toBe("failure");
  });

  it("deleteRole success emits rbac.role.delete", async () => {
    await roleRepo.create("admin");
    const role = await roleRepo.findByName("admin");
    const req: any = { params: { id: role!.id } };
    const res = jsonRes();
    await controller.deleteRole(req, res);
    expect(res.statusCode).toBe(200);
    const emitted = emittedEvent("rbac.role.delete");
    expect(emitted).toBeDefined();
    expect(emitted!.outcome).toBe("success");
  });

  it("createPermission success emits rbac.permission.create", async () => {
    const req: any = {
      body: { key: "orders:read", resource: "orders", action: "read" },
    };
    const res = jsonRes();
    await controller.createPermission(req, res);
    expect(res.statusCode).toBe(201);
    const emitted = emittedEvent("rbac.permission.create");
    expect(emitted).toBeDefined();
    expect(emitted!.outcome).toBe("success");
  });

  it("assignRoleToUser success emits rbac.user-role.grant", async () => {
    await roleRepo.create("admin");
    const role = await roleRepo.findByName("admin");
    const req: any = { params: { userId: "user-1" }, body: { roleId: role!.id } };
    const res = jsonRes();
    await controller.assignRoleToUser(req, res);
    expect(res.statusCode).toBe(200);
    const emitted = emittedEvent("rbac.user-role.grant");
    expect(emitted).toBeDefined();
    expect(emitted!.outcome).toBe("success");
  });

  it("revokeRoleFromUser success emits rbac.user-role.revoke", async () => {
    await roleRepo.create("admin");
    const role = await roleRepo.findByName("admin");
    const req: any = { params: { userId: "user-1", roleId: role!.id } };
    const res = jsonRes();
    await controller.revokeRoleFromUser(req, res);
    expect(res.statusCode).toBe(200);
    const emitted = emittedEvent("rbac.user-role.revoke");
    expect(emitted).toBeDefined();
    expect(emitted!.outcome).toBe("success");
  });

  it("grantPermissionToUser success emits rbac.user-permission.grant", async () => {
    await permRepo.create("orders:read", "orders", "read");
    const perm = await permRepo.findByKey("orders:read");
    const req: any = {
      params: { userId: "user-1" },
      body: { permissionId: perm!.id },
    };
    const res = jsonRes();
    await controller.grantPermissionToUser(req, res);
    expect(res.statusCode).toBe(200);
    const emitted = emittedEvent("rbac.user-permission.grant");
    expect(emitted).toBeDefined();
    expect(emitted!.outcome).toBe("success");
  });

  it("revokePermissionFromUser success emits rbac.user-permission.revoke", async () => {
    await permRepo.create("orders:read", "orders", "read");
    const perm = await permRepo.findByKey("orders:read");
    const req: any = {
      params: { userId: "user-1", permissionId: perm!.id },
    };
    const res = jsonRes();
    await controller.revokePermissionFromUser(req, res);
    expect(res.statusCode).toBe(200);
    const emitted = emittedEvent("rbac.user-permission.revoke");
    expect(emitted).toBeDefined();
    expect(emitted!.outcome).toBe("success");
  });
});
