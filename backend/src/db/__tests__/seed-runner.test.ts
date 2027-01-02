import { describe, it, expect } from "vitest";
import { SeedRunner, StubbedSeedExecutor } from "../seed-runner.js";

describe("SeedRunner.seedDefaults", () => {
  it("ensures the admin, user and viewer roles", async () => {
    const executor = new StubbedSeedExecutor();
    const runner = SeedRunner.createNull(executor);

    const result = await runner.seedDefaults();

    expect(result.roles).toEqual(["admin", "user", "viewer"]);
    expect(executor.roles.get("admin")?.name).toBe("admin");
    expect(executor.roles.get("user")?.name).toBe("user");
    expect(executor.roles.get("viewer")?.name).toBe("viewer");
  });

  it("ensures default permissions", async () => {
    const executor = new StubbedSeedExecutor();
    const runner = SeedRunner.createNull(executor);

    const result = await runner.seedDefaults();

    expect(result.permissions).toEqual(["*:*", "profile:read", "profile:write"]);
    expect(executor.permissions.get("*:*")?.key).toBe("*:*");
    expect(executor.permissions.get("profile:read")?.key).toBe("profile:read");
    expect(executor.permissions.get("profile:write")?.key).toBe("profile:write");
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

  it("is idempotent: no duplicates on repeat", async () => {
    const executor = new StubbedSeedExecutor();
    const runner = SeedRunner.createNull(executor);

    const first = await runner.seedDefaults();
    const second = await runner.seedDefaults();

    expect(second).toEqual(first);
    expect(executor.roles.size).toBe(3);
    expect(executor.permissions.size).toBe(3);
    expect(executor.rolePermissions.size).toBe(4);
  });
});
