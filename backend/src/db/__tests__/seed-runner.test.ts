import { describe, it, expect } from "vitest";
import { SeedRunner, StubbedSeedExecutor } from "../seed-runner.js";

describe("SeedRunner.seedDefaults", () => {
  it("ensures the admin, user and viewer roles", async () => {
    const executor = new StubbedSeedExecutor();
    const runner = SeedRunner.createNull(executor);

    const result = await runner.seedDefaults();

    expect(result.roles).toEqual(["admin", "user", "viewer"]);
    const admin = executor.roles.get("admin")!;
    const user = executor.roles.get("user")!;
    const viewer = executor.roles.get("viewer")!;
    expect(admin.name).toBe("admin");
    expect(admin.description).toBe("Full administrative access");
    expect(user.name).toBe("user");
    expect(user.description).toBe("Default authenticated user");
    expect(viewer.name).toBe("viewer");
    expect(viewer.description).toBe("Read-only access");
  });

  it("ensures default permissions", async () => {
    const executor = new StubbedSeedExecutor();
    const runner = SeedRunner.createNull(executor);

    const result = await runner.seedDefaults();

    expect(result.permissions).toEqual(["*:*", "profile:read", "profile:write"]);
    const allAccess = executor.permissions.get("*:*")!;
    const profileRead = executor.permissions.get("profile:read")!;
    const profileWrite = executor.permissions.get("profile:write")!;
    expect(allAccess.key).toBe("*:*");
    expect(allAccess.resource).toBe("*");
    expect(allAccess.action).toBe("*");
    expect(allAccess.scope).toBeNull();
    expect(profileRead.key).toBe("profile:read");
    expect(profileRead.resource).toBe("profile");
    expect(profileRead.action).toBe("read");
    expect(profileWrite.key).toBe("profile:write");
    expect(profileWrite.resource).toBe("profile");
    expect(profileWrite.action).toBe("write");
  });

  it("grants *:* to admin, profile:read and profile:write to user, profile:read to viewer", async () => {
    const executor = new StubbedSeedExecutor();
    const runner = SeedRunner.createNull(executor);

    await runner.seedDefaults();

    const adminId = executor.roles.get("admin")!.id;
    const userId = executor.roles.get("user")!.id;
    const viewerId = executor.roles.get("viewer")!.id;
    const allAccessId = executor.permissions.get("*:*")!.id;
    const profileReadId = executor.permissions.get("profile:read")!.id;
    const profileWriteId = executor.permissions.get("profile:write")!.id;

    expect(executor.rolePermissions.has(`${adminId}::${allAccessId}`)).toBe(true);
    expect(executor.rolePermissions.has(`${userId}::${profileReadId}`)).toBe(true);
    expect(executor.rolePermissions.has(`${userId}::${profileWriteId}`)).toBe(true);
    expect(executor.rolePermissions.has(`${viewerId}::${profileReadId}`)).toBe(true);
    expect(executor.rolePermissions.size).toBe(4);
  });

  it("is idempotent: no duplicates on repeat, no repeat grants", async () => {
    const executor = new StubbedSeedExecutor();
    const runner = SeedRunner.createNull(executor);

    const first = await runner.seedDefaults();
    const grantCallsAfterFirst = executor.createRolePermissionCalls;

    const second = await runner.seedDefaults();

    expect(second).toEqual(first);
    expect(executor.roles.size).toBe(3);
    expect(executor.permissions.size).toBe(3);
    expect(executor.rolePermissions.size).toBe(4);
    expect(executor.createRolePermissionCalls).toBe(grantCallsAfterFirst);
  });
});
