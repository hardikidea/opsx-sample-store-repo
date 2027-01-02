import { MigrationRunner } from "./migration-runner.js";
import { SeedRunner } from "./seed-runner.js";

export class DatabaseBootstrap {
  private readonly migrationRunner: MigrationRunner;
  private readonly seedRunner: SeedRunner;
  private readonly startServer: () => Promise<void>;

  static create(): DatabaseBootstrap {
    return new DatabaseBootstrap(
      MigrationRunner.create(),
      SeedRunner.create(),
      async () => {
        // The HTTP server is started by the caller (backend/src/index.ts)
        // only after bootstrap completes successfully.
      },
    );
  }

  static createNull(
    migrationRunner: MigrationRunner,
    seedRunner: SeedRunner,
    startServer: () => Promise<void>,
  ): DatabaseBootstrap {
    return new DatabaseBootstrap(migrationRunner, seedRunner, startServer);
  }

  private constructor(
    migrationRunner: MigrationRunner,
    seedRunner: SeedRunner,
    startServer: () => Promise<void>,
  ) {
    this.migrationRunner = migrationRunner;
    this.seedRunner = seedRunner;
    this.startServer = startServer;
  }

  async bootstrap(): Promise<void> {
    try {
      await this.migrationRunner.runMigrations();
    } catch {
      // Fail fast: a migration failure is fatal. Exit non-zero and do not
      // start the HTTP server.
      process.exit(1);
      return;
    }
    await this.seedRunner.seedDefaults();
    await this.startServer();
  }
}
