import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { DatabaseBootstrap } from "../database-bootstrap.js";
import { MigrationRunner, StubbedMigrationExecutor } from "../migration-runner.js";
import { SeedRunner, StubbedSeedExecutor } from "../seed-runner.js";

describe("DatabaseBootstrap.bootstrap", () => {
  let originalExit: typeof process.exit;
  let exitCode: number | undefined;

  beforeEach(() => {
    exitCode = undefined;
    originalExit = process.exit;
    process.exit = ((_code?: number) => {
      exitCode = _code;
    }) as typeof process.exit;
  });

  afterEach(() => {
    process.exit = originalExit;
  });

  it("runs migrate, then seed, then starts the server", async () => {
    const migrationStub = new StubbedMigrationExecutor({
      appliedMigrations: ["20270102000000_init_rbac_schema"],
    });
    const seedStub = new StubbedSeedExecutor();
    let started = false;

    const bootstrap = DatabaseBootstrap.createNull(
      MigrationRunner.createNull(migrationStub),
      SeedRunner.createNull(seedStub),
      async () => {
        started = true;
      },
    );

    await bootstrap.bootstrap();

    expect(migrationStub.deployCalls).toBe(1);
    expect(seedStub.roles.size).toBe(3);
    expect(started).toBe(true);
    expect(exitCode).toBeUndefined();
  });

  it("exits non-zero and does not start the server when migration fails", async () => {
    const migrationStub = new StubbedMigrationExecutor({ deployShouldThrow: true });
    const seedStub = new StubbedSeedExecutor();
    let started = false;

    const bootstrap = DatabaseBootstrap.createNull(
      MigrationRunner.createNull(migrationStub),
      SeedRunner.createNull(seedStub),
      async () => {
        started = true;
      },
    );

    await bootstrap.bootstrap();

    expect(exitCode).toBe(1);
    expect(started).toBe(false);
    expect(seedStub.roles.size).toBe(0);
  });
});
