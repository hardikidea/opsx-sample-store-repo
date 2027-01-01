import { describe, it, expect } from "vitest";
import { requirePermission } from "../middleware/requirePermission.js";
import { requirePermissions } from "../middleware/requirePermissions.js";
import { requireAnyPermission } from "../middleware/requireAnyPermission.js";
import { requireRole } from "../middleware/requireRole.js";
import { requireAnyRole } from "../middleware/requireAnyRole.js";
import { requireAllRoles } from "../middleware/requireAllRoles.js";

function fakeRes() {
  let statusCode = 200;
  let body: any = null;
  const res = {
    status(code: number) {
      statusCode = code;
      return res;
    },
    json(payload: any) {
      body = payload;
      return res;
    },
    get statusCode() {
      return statusCode;
    },
    get body() {
      return body;
    },
  } as any;
  return res;
}

function fakeNext() {
  const next = () => {
    next.called = true;
  };
  next.called = false;
  return next;
}

const adminUser = {
  sub: "user-1",
  roles: ["admin"],
  permissions: ["admin:*"],
};

const editorUser = {
  sub: "user-2",
  roles: ["editor"],
  permissions: ["orders:read", "orders:write"],
};

const viewerUser = {
  sub: "user-3",
  roles: ["viewer"],
  permissions: ["profile:read"],
};

describe("rbac middleware guards", () => {
  describe("requirePermission", () => {
    it("calls next when user has the permission", () => {
      const req: any = { user: editorUser };
      const res = fakeRes();
      const next = fakeNext();
      requirePermission("orders:read")(req, res, next);
      expect(next.called).toBe(true);
      expect(res.statusCode).toBe(200);
    });

    it("returns 403 when user lacks the permission", () => {
      const req: any = { user: viewerUser };
      const res = fakeRes();
      const next = fakeNext();
      requirePermission("orders:write")(req, res, next);
      expect(res.statusCode).toBe(403);
      expect(res.body.error).toBe("forbidden");
      expect(next.called).toBe(false);
    });

    it("returns 401 when there is no user", () => {
      const req: any = { user: undefined };
      const res = fakeRes();
      const next = fakeNext();
      requirePermission("orders:read")(req, res, next);
      expect(res.statusCode).toBe(401);
      expect(res.body.error).toBe("authentication required");
    });

    it("grants super-wildcard *:* for any permission", () => {
      const req: any = { user: { ...adminUser, permissions: ["*:*"] } };
      const res = fakeRes();
      const next = fakeNext();
      requirePermission("orders:delete")(req, res, next);
      expect(next.called).toBe(true);
    });

    it("grants resource wildcard orders:* for any orders action", () => {
      const req: any = { user: { ...editorUser, permissions: ["orders:*"] } };
      const res = fakeRes();
      const next = fakeNext();
      requirePermission("orders:delete")(req, res, next);
      expect(next.called).toBe(true);
    });

    it("does NOT grant admin:* for orders actions", () => {
      const req: any = { user: { ...adminUser, permissions: ["admin:*"] } };
      const res = fakeRes();
      const next = fakeNext();
      requirePermission("orders:delete")(req, res, next);
      expect(res.statusCode).toBe(403);
      expect(next.called).toBe(false);
    });

    it("matches resource-scoped permission exactly", () => {
      const req: any = {
        user: { ...editorUser, permissions: ["orders:read:order-123"] },
      };
      const res = fakeRes();
      const next = fakeNext();
      requirePermission("orders:read:order-123")(req, res, next);
      expect(next.called).toBe(true);
    });

    it("does not match a different scope", () => {
      const req: any = {
        user: { ...editorUser, permissions: ["orders:read:order-123"] },
      };
      const res = fakeRes();
      const next = fakeNext();
      requirePermission("orders:read:order-456")(req, res, next);
      expect(res.statusCode).toBe(403);
      expect(next.called).toBe(false);
    });

    it("matches unscoped requirement with scoped grant", () => {
      const req: any = {
        user: { ...editorUser, permissions: ["orders:read:order-123"] },
      };
      const res = fakeRes();
      const next = fakeNext();
      requirePermission("orders:read")(req, res, next);
      expect(next.called).toBe(true);
    });
  });

  describe("requirePermissions (all-of)", () => {
    it("calls next when user has all permissions", () => {
      const req: any = { user: editorUser };
      const res = fakeRes();
      const next = fakeNext();
      requirePermissions(["orders:read", "orders:write"])(req, res, next);
      expect(next.called).toBe(true);
    });

    it("returns 403 when user lacks any one permission", () => {
      const req: any = { user: editorUser };
      const res = fakeRes();
      const next = fakeNext();
      requirePermissions(["orders:read", "orders:delete"])(req, res, next);
      expect(res.statusCode).toBe(403);
      expect(res.body.error).toBe("forbidden");
      expect(next.called).toBe(false);
    });

    it("calls next when allowedPermissions is empty", () => {
      const req: any = { user: editorUser };
      const res = fakeRes();
      const next = fakeNext();
      requirePermissions([])(req, res, next);
      expect(next.called).toBe(true);
    });

    it("returns 401 when there is no user", () => {
      const req: any = { user: undefined };
      const res = fakeRes();
      const next = fakeNext();
      requirePermissions(["orders:read"])(req, res, next);
      expect(res.statusCode).toBe(401);
      expect(res.body.error).toBe("authentication required");
      expect(next.called).toBe(false);
    });

    it("calls next when resource wildcard orders:* covers all orders actions", () => {
      const req: any = { user: { ...editorUser, permissions: ["orders:*"] } };
      const res = fakeRes();
      const next = fakeNext();
      requirePermissions(["orders:read", "orders:write", "orders:delete"])(req, res, next);
      expect(next.called).toBe(true);
    });

    it("returns 403 when resource wildcard orders:* does not cover users action", () => {
      const req: any = { user: { ...editorUser, permissions: ["orders:*"] } };
      const res = fakeRes();
      const next = fakeNext();
      requirePermissions(["orders:read", "users:write"])(req, res, next);
      expect(res.statusCode).toBe(403);
      expect(next.called).toBe(false);
    });

    it("calls next when scoped grant satisfies unscoped requirement", () => {
      const req: any = { user: { ...editorUser, permissions: ["orders:read:order-123"] } };
      const res = fakeRes();
      const next = fakeNext();
      requirePermissions(["orders:read"])(req, res, next);
      expect(next.called).toBe(true);
    });

    it("returns 403 when unscoped grant does not satisfy scoped requirement", () => {
      const req: any = { user: { ...editorUser, permissions: ["orders:read"] } };
      const res = fakeRes();
      const next = fakeNext();
      requirePermissions(["orders:read:order-123"])(req, res, next);
      expect(res.statusCode).toBe(403);
      expect(next.called).toBe(false);
    });
  });

  describe("requireAnyPermission (any-of)", () => {
    it("calls next when user has at least one permission", () => {
      const req: any = { user: editorUser };
      const res = fakeRes();
      const next = fakeNext();
      requireAnyPermission(["admin:*", "orders:read"])(req, res, next);
      expect(next.called).toBe(true);
    });

    it("calls next when resource wildcard orders:* matches any orders action", () => {
      const req: any = { user: { ...editorUser, permissions: ["orders:*"] } };
      const res = fakeRes();
      const next = fakeNext();
      requireAnyPermission(["orders:delete", "users:read"])(req, res, next);
      expect(next.called).toBe(true);
    });

    it("calls next when scoped grant satisfies unscoped any-of requirement", () => {
      const req: any = { user: { ...editorUser, permissions: ["orders:read:order-123"] } };
      const res = fakeRes();
      const next = fakeNext();
      requireAnyPermission(["orders:read", "users:write"])(req, res, next);
      expect(next.called).toBe(true);
    });

    it("returns 403 when no scoped grant matches unscoped requirement", () => {
      const req: any = { user: { ...editorUser, permissions: ["orders:write:order-123"] } };
      const res = fakeRes();
      const next = fakeNext();
      requireAnyPermission(["orders:read", "users:write"])(req, res, next);
      expect(res.statusCode).toBe(403);
      expect(next.called).toBe(false);
    });

    it("returns 403 when user matches none", () => {
      const req: any = { user: viewerUser };
      const res = fakeRes();
      const next = fakeNext();
      requireAnyPermission(["orders:write", "admin:*"])(req, res, next);
      expect(res.statusCode).toBe(403);
      expect(res.body.error).toBe("forbidden");
      expect(next.called).toBe(false);
    });

    it("returns 403 when allowedPermissions is empty", () => {
      const req: any = { user: editorUser };
      const res = fakeRes();
      const next = fakeNext();
      requireAnyPermission([])(req, res, next);
      expect(res.statusCode).toBe(403);
      expect(next.called).toBe(false);
    });

    it("returns 401 when there is no user", () => {
      const req: any = { user: undefined };
      const res = fakeRes();
      const next = fakeNext();
      requireAnyPermission(["orders:read"])(req, res, next);
      expect(res.statusCode).toBe(401);
      expect(res.body.error).toBe("authentication required");
      expect(next.called).toBe(false);
    });
  });

  describe("requireRole", () => {
    it("calls next when user holds the role", () => {
      const req: any = { user: adminUser };
      const res = fakeRes();
      const next = fakeNext();
      requireRole(["admin"])(req, res, next);
      expect(next.called).toBe(true);
    });

    it("returns 403 when user does not hold the role", () => {
      const req: any = { user: viewerUser };
      const res = fakeRes();
      const next = fakeNext();
      requireRole(["admin"])(req, res, next);
      expect(res.statusCode).toBe(403);
      expect(res.body.error).toBe("forbidden");
      expect(next.called).toBe(false);
    });

    it("returns 403 when allowedRoles is empty", () => {
      const req: any = { user: { sub: "user-1", roles: ["admin"], permissions: [] } };
      const res = fakeRes();
      const next = fakeNext();
      requireRole([])(req, res, next);
      expect(res.statusCode).toBe(403);
      expect(next.called).toBe(false);
    });

    it("returns 401 when there is no user", () => {
      const req: any = { user: undefined };
      const res = fakeRes();
      const next = fakeNext();
      requireRole(["admin"])(req, res, next);
      expect(res.statusCode).toBe(401);
      expect(next.called).toBe(false);
    });
  });

  describe("requireAnyRole", () => {
    it("calls next when user holds any of the roles", () => {
      const req: any = { user: editorUser };
      const res = fakeRes();
      const next = fakeNext();
      requireAnyRole(["admin", "editor"])(req, res, next);
      expect(next.called).toBe(true);
    });

    it("calls next when user holds a single matching role", () => {
      const req: any = { user: { roles: ["editor"], permissions: [] } };
      const res = fakeRes();
      const next = fakeNext();
      requireAnyRole(["editor"])(req, res, next);
      expect(next.called).toBe(true);
    });

    it("returns 403 when user holds none of the roles", () => {
      const req: any = { user: viewerUser };
      const res = fakeRes();
      const next = fakeNext();
      requireAnyRole(["admin", "editor"])(req, res, next);
      expect(res.statusCode).toBe(403);
      expect(res.body.error).toBe("forbidden");
      expect(next.called).toBe(false);
    });

    it("returns 403 when allowedRoles is empty", () => {
      const req: any = { user: editorUser };
      const res = fakeRes();
      const next = fakeNext();
      requireAnyRole([])(req, res, next);
      expect(res.statusCode).toBe(403);
      expect(next.called).toBe(false);
    });

    it("returns 401 when there is no user", () => {
      const req: any = { user: undefined };
      const res = fakeRes();
      const next = fakeNext();
      requireAnyRole(["admin"])(req, res, next);
      expect(res.statusCode).toBe(401);
      expect(res.body.error).toBe("authentication required");
      expect(next.called).toBe(false);
    });
  });

  describe("requireAllRoles", () => {
    it("calls next when user holds all roles", () => {
      const req: any = {
        user: { ...editorUser, roles: ["editor", "viewer"] },
      };
      const res = fakeRes();
      const next = fakeNext();
      requireAllRoles(["editor", "viewer"])(req, res, next);
      expect(next.called).toBe(true);
    });

    it("calls next when user holds a single required role", () => {
      const req: any = { user: { roles: ["editor"], permissions: [] } };
      const res = fakeRes();
      const next = fakeNext();
      requireAllRoles(["editor"])(req, res, next);
      expect(next.called).toBe(true);
    });

    it("returns 403 when user lacks one of the roles", () => {
      const req: any = { user: editorUser };
      const res = fakeRes();
      const next = fakeNext();
      requireAllRoles(["editor", "admin"])(req, res, next);
      expect(res.statusCode).toBe(403);
      expect(res.body.error).toBe("forbidden");
      expect(next.called).toBe(false);
    });

    it("returns 403 when required role matches nothing", () => {
      const req: any = { user: { roles: [], permissions: [] } };
      const res = fakeRes();
      const next = fakeNext();
      requireAllRoles(["editor"])(req, res, next);
      expect(res.statusCode).toBe(403);
      expect(next.called).toBe(false);
    });

    it("calls next when allowedRoles is empty", () => {
      const req: any = { user: editorUser };
      const res = fakeRes();
      const next = fakeNext();
      requireAllRoles([])(req, res, next);
      expect(next.called).toBe(true);
    });

    it("returns 401 when there is no user", () => {
      const req: any = { user: undefined };
      const res = fakeRes();
      const next = fakeNext();
      requireAllRoles(["editor"])(req, res, next);
      expect(res.statusCode).toBe(401);
      expect(res.body.error).toBe("authentication required");
      expect(next.called).toBe(false);
    });
  });
});
