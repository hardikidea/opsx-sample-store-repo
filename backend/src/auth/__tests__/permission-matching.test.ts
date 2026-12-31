import { describe, it, expect } from "vitest";
import {
  permissionMatches,
  hasPermission,
  hasAllPermissions,
  hasAnyPermission,
  hasRole,
  hasAnyRole,
  hasAllRoles,
  parsePermission,
} from "../middleware/permission-matching.js";

describe("parsePermission", () => {
  it("parses resource:action", () => {
    expect(parsePermission("orders:read")).toEqual({
      resource: "orders",
      action: "read",
    });
  });

  it("parses resource:action:scope", () => {
    expect(parsePermission("orders:read:order-123")).toEqual({
      resource: "orders",
      action: "read",
      scope: "order-123",
    });
  });

  it("parses wildcard resource:*", () => {
    expect(parsePermission("orders:*")).toEqual({
      resource: "orders",
      action: "*",
    });
  });

  it("parses super wildcard *:*", () => {
    expect(parsePermission("*:*")).toEqual({
      resource: "*",
      action: "*",
    });
  });
});

describe("permissionMatches", () => {
  it("matches exact permission", () => {
    expect(permissionMatches("orders:read", "orders:read")).toBe(true);
  });

  it("does not match different permission", () => {
    expect(permissionMatches("orders:write", "orders:read")).toBe(false);
  });

  it("matches super wildcard *:* against any permission", () => {
    expect(permissionMatches("orders:delete", "*:*")).toBe(true);
    expect(permissionMatches("users:write", "*:*")).toBe(true);
  });

  it("matches resource wildcard resource:* against any action on resource", () => {
    expect(permissionMatches("orders:read", "orders:*")).toBe(true);
    expect(permissionMatches("orders:write", "orders:*")).toBe(true);
    expect(permissionMatches("orders:delete", "orders:*")).toBe(true);
  });

  it("does NOT match resource wildcard against different resource", () => {
    expect(permissionMatches("users:read", "orders:*")).toBe(false);
  });

  it("matches resource-scoped permission exactly", () => {
    expect(
      permissionMatches("orders:read:order-123", "orders:read:order-123")
    ).toBe(true);
  });

  it("does not match different scope", () => {
    expect(
      permissionMatches("orders:read:order-456", "orders:read:order-123")
    ).toBe(false);
  });

  it("matches unscoped requirement with scoped grant", () => {
    expect(permissionMatches("orders:read", "orders:read:order-123")).toBe(
      true
    );
  });

  it("does not match scoped requirement with unscoped grant", () => {
    expect(permissionMatches("orders:read:order-123", "orders:read")).toBe(
      false
    );
  });
});

describe("hasPermission", () => {
  it("returns true when permission is in list", () => {
    expect(hasPermission("orders:read", ["orders:read"])).toBe(true);
  });

  it("returns false when permission is not in list", () => {
    expect(hasPermission("orders:write", ["orders:read"])).toBe(false);
  });

  it("returns true with wildcard match", () => {
    expect(hasPermission("orders:delete", ["orders:*"])).toBe(true);
  });

  it("returns true with super wildcard", () => {
    expect(hasPermission("anything:do", ["*:*"])).toBe(true);
  });

  it("returns false for empty list", () => {
    expect(hasPermission("orders:read", [])).toBe(false);
  });
});

describe("hasAllPermissions", () => {
  it("returns true when all permissions are present", () => {
    expect(
      hasAllPermissions(["orders:read", "orders:write"], ["orders:read", "orders:write"])
    ).toBe(true);
  });

  it("returns false when any permission is missing", () => {
    expect(
      hasAllPermissions(["orders:read", "orders:delete"], ["orders:read"])
    ).toBe(false);
  });

  it("returns true for empty required list", () => {
    expect(hasAllPermissions([], ["orders:read"])).toBe(true);
  });
});

describe("hasAnyPermission", () => {
  it("returns true when any permission matches", () => {
    expect(
      hasAnyPermission(["admin:*", "orders:read"], ["orders:read"])
    ).toBe(true);
  });

  it("returns false when none match", () => {
    expect(
      hasAnyPermission(["admin:*", "users:write"], ["orders:read"])
    ).toBe(false);
  });

  it("returns false for empty required list", () => {
    expect(hasAnyPermission([], ["orders:read"])).toBe(false);
  });
});

describe("hasRole / hasAnyRole / hasAllRoles", () => {
  it("hasRole returns true when role is present", () => {
    expect(hasRole("admin", ["admin", "user"])).toBe(true);
  });

  it("hasRole returns false when role is absent", () => {
    expect(hasRole("admin", ["user"])).toBe(false);
  });

  it("hasAnyRole returns true when any role matches", () => {
    expect(hasAnyRole(["admin", "editor"], ["editor"])).toBe(true);
  });

  it("hasAnyRole returns false when none match", () => {
    expect(hasAnyRole(["admin", "editor"], ["viewer"])).toBe(false);
  });

  it("hasAnyRole returns false for empty roles", () => {
    expect(hasAnyRole(["admin"], [])).toBe(false);
  });

  it("hasAllRoles returns true when all roles match", () => {
    expect(hasAllRoles(["admin", "editor"], ["admin", "editor"])).toBe(true);
  });

  it("hasAllRoles returns false when any role is missing", () => {
    expect(hasAllRoles(["admin", "editor"], ["editor"])).toBe(false);
  });

  it("hasAllRoles returns true for empty required roles", () => {
    expect(hasAllRoles([], ["editor"])).toBe(true);
  });
});
