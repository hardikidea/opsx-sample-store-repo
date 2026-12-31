import { describe, it, expect } from "vitest";
import { RbacController } from "../controllers/rbac.controller.js";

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

class FailingRoleService {
  async createRole() {
    throw new Error("db error");
  }
  async listRoles() {
    throw new Error("db error");
  }
  async findRoleById() {
    throw new Error("db error");
  }
  async updateRole() {
    throw new Error("db error");
  }
  async deleteRole() {
    throw new Error("db error");
  }
}

class FailingPermissionService {
  async createPermission() {
    throw new Error("db error");
  }
  async listPermissions() {
    throw new Error("db error");
  }
}

class FailingUserRoleService {
  async assignRole() {
    throw new Error("db error");
  }
  async revokeRole() {
    throw new Error("db error");
  }
  async getUserRoles() {
    throw new Error("db error");
  }
}

class FailingUserPermissionService {
  async grantPermission() {
    throw new Error("db error");
  }
  async revokePermission() {
    throw new Error("db error");
  }
  async getUserPermissions() {
    throw new Error("db error");
  }
}

describe("RbacController unit (error paths)", () => {
  it("createRole returns 500 on service failure", async () => {
    const controller = new RbacController(
      new FailingRoleService() as any,
      new FailingPermissionService() as any,
      new FailingUserRoleService() as any,
      new FailingUserPermissionService() as any
    );
    const req: any = { body: { name: "admin" } };
    const res = jsonRes();
    await controller.createRole(req, res);
    expect(res.statusCode).toBe(500);
  });

  it("listRoles returns 500 on service failure", async () => {
    const controller = new RbacController(
      new FailingRoleService() as any,
      new FailingPermissionService() as any,
      new FailingUserRoleService() as any,
      new FailingUserPermissionService() as any
    );
    const req: any = {};
    const res = jsonRes();
    await controller.listRoles(req, res);
    expect(res.statusCode).toBe(500);
  });

  it("createPermission returns 500 on service failure", async () => {
    const controller = new RbacController(
      new FailingRoleService() as any,
      new FailingPermissionService() as any,
      new FailingUserRoleService() as any,
      new FailingUserPermissionService() as any
    );
    const req: any = { body: { key: "orders:read", resource: "orders", action: "read" } };
    const res = jsonRes();
    await controller.createPermission(req, res);
    expect(res.statusCode).toBe(500);
  });

  it("assignRoleToUser returns 500 on service failure", async () => {
    const controller = new RbacController(
      new FailingRoleService() as any,
      new FailingPermissionService() as any,
      new FailingUserRoleService() as any,
      new FailingUserPermissionService() as any
    );
    const req: any = { params: { userId: "user-1" }, body: { roleId: "role-1" } };
    const res = jsonRes();
    await controller.assignRoleToUser(req, res);
    expect(res.statusCode).toBe(500);
  });

  it("revokeRoleFromUser returns 500 on service failure", async () => {
    const controller = new RbacController(
      new FailingRoleService() as any,
      new FailingPermissionService() as any,
      new FailingUserRoleService() as any,
      new FailingUserPermissionService() as any
    );
    const req: any = { params: { userId: "user-1", roleId: "role-1" } };
    const res = jsonRes();
    await controller.revokeRoleFromUser(req, res);
    expect(res.statusCode).toBe(500);
  });

  it("grantPermissionToUser returns 500 on service failure", async () => {
    const controller = new RbacController(
      new FailingRoleService() as any,
      new FailingPermissionService() as any,
      new FailingUserRoleService() as any,
      new FailingUserPermissionService() as any
    );
    const req: any = { params: { userId: "user-1" }, body: { permissionId: "perm-1" } };
    const res = jsonRes();
    await controller.grantPermissionToUser(req, res);
    expect(res.statusCode).toBe(500);
  });

  it("revokePermissionFromUser returns 500 on service failure", async () => {
    const controller = new RbacController(
      new FailingRoleService() as any,
      new FailingPermissionService() as any,
      new FailingUserRoleService() as any,
      new FailingUserPermissionService() as any
    );
    const req: any = { params: { userId: "user-1", permissionId: "perm-1" } };
    const res = jsonRes();
    await controller.revokePermissionFromUser(req, res);
    expect(res.statusCode).toBe(500);
  });

  it("getUserRoles returns 500 on service failure", async () => {
    const controller = new RbacController(
      new FailingRoleService() as any,
      new FailingPermissionService() as any,
      new FailingUserRoleService() as any,
      new FailingUserPermissionService() as any
    );
    const req: any = { params: { userId: "user-1" } };
    const res = jsonRes();
    await controller.getUserRoles(req, res);
    expect(res.statusCode).toBe(500);
  });

  it("getUserPermissions returns 500 on service failure", async () => {
    const controller = new RbacController(
      new FailingRoleService() as any,
      new FailingPermissionService() as any,
      new FailingUserRoleService() as any,
      new FailingUserPermissionService() as any
    );
    const req: any = { params: { userId: "user-1" } };
    const res = jsonRes();
    await controller.getUserPermissions(req, res);
    expect(res.statusCode).toBe(500);
  });

  it("updateRole returns 500 on service failure", async () => {
    const controller = new RbacController(
      new FailingRoleService() as any,
      new FailingPermissionService() as any,
      new FailingUserRoleService() as any,
      new FailingUserPermissionService() as any
    );
    const req: any = { params: { id: "role-1" }, body: { name: "new" } };
    const res = jsonRes();
    await controller.updateRole(req, res);
    expect(res.statusCode).toBe(500);
  });

  it("deleteRole returns 500 on service failure", async () => {
    const controller = new RbacController(
      new FailingRoleService() as any,
      new FailingPermissionService() as any,
      new FailingUserRoleService() as any,
      new FailingUserPermissionService() as any
    );
    const req: any = { params: { id: "role-1" } };
    const res = jsonRes();
    await controller.deleteRole(req, res);
    expect(res.statusCode).toBe(500);
  });

  it("getRole returns 500 on service failure", async () => {
    const controller = new RbacController(
      new FailingRoleService() as any,
      new FailingPermissionService() as any,
      new FailingUserRoleService() as any,
      new FailingUserPermissionService() as any
    );
    const req: any = { params: { id: "role-1" } };
    const res = jsonRes();
    await controller.getRole(req, res);
    expect(res.statusCode).toBe(500);
  });
});
