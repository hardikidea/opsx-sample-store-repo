import { describe, it, expect } from "vitest";
import {
  MigrationRunner,
  MigrationError,
  StubbedMigrationExecutor,
} from "../migration-runner.js";

describe("MigrationRunner.runMigrations", () => {
  it("applies pending migrations and returns their names", async () => {
    const executor = new StubbedMigrationExecutor({
      appliedMigrations: ["20270102000000_init_rbac_schema"],
    });
    const runner = MigrationRunner.createNull(executor);

    const applied = await runner.runMigrations();

    expect(applied).toEqual(["20270102000000_init_rbac_schema"]);
    expect(executor.deployCalls).toBe(1);
  });

  it("returns an empty list when no migrations are applied", async () => {
    const executor = new StubbedMigrationExecutor();
    const runner = MigrationRunner.createNull(executor);

    const applied = await runner.runMigrations();

    expect(applied).toEqual([]);
  });

  it("throws MigrationError when the deploy fails", async () => {
    const executor = new StubbedMigrationExecutor({ deployShouldThrow: true });
    const runner = MigrationRunner.createNull(executor);

    await expect(runner.runMigrations()).rejects.toThrow(MigrationError);
  });

  it("carries the failed migration name and cause on MigrationError", async () => {
    const executor = new StubbedMigrationExecutor({ deployShouldThrow: true });
    const runner = MigrationRunner.createNull(executor);

    try {
      await runner.runMigrations();
    } catch (error) {
      expect(error).toBeInstanceOf(MigrationError);
      expect((error as MigrationError).name).toBe("MigrationError");
      expect((error as MigrationError).message).toContain("migrate deploy");
      expect((error as MigrationError).migrationName).toBe("migrate deploy");
      expect((error as MigrationError).cause).toMatchObject({
        message: "prisma migrate deploy failed",
      });
      return;
    }
    throw new Error("expected MigrationError to be thrown");
  });
});

describe("MigrationRunner.rollbackMigration", () => {
  it("reverts the last applied migration", async () => {
    const executor = new StubbedMigrationExecutor();
    const runner = MigrationRunner.createNull(executor);

    await runner.rollbackMigration();

    expect(executor.rollbackCalls).toBe(1);
  });

  it("throws MigrationError with name 'migrate rollback' when the rollback fails", async () => {
    const executor = new StubbedMigrationExecutor({ rollbackShouldThrow: true });
    const runner = MigrationRunner.createNull(executor);

    try {
      await runner.rollbackMigration();
    } catch (error) {
      expect(error).toBeInstanceOf(MigrationError);
      expect((error as MigrationError).migrationName).toBe("migrate rollback");
      expect((error as MigrationError).cause).toMatchObject({
        message: "prisma migrate rollback failed",
      });
      return;
    }
    throw new Error("expected MigrationError to be thrown");
  });
});
