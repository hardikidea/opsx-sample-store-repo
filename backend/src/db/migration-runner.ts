import { execSync } from "child_process";

export class MigrationError extends Error {
  readonly migrationName: string;
  readonly cause: unknown;

  constructor(migrationName: string, cause: unknown) {
    super(`Migration failed: ${migrationName}`);
    this.name = "MigrationError";
    this.migrationName = migrationName;
    this.cause = cause;
  }
}

interface MigrationExecutor {
  deploy(): Promise<string[]>;
  rollback(): Promise<void>;
}

// Shells out to the Prisma CLI against the configured MySQL database.
class PrismaCliExecutor implements MigrationExecutor {
  async deploy(): Promise<string[]> {
    const stdout = execSync("npx prisma migrate deploy", {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    }).toString();
    return parseAppliedMigrations(stdout);
  }

  async rollback(): Promise<void> {
    execSync("npx prisma migrate rollback", {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
  }
}

function parseAppliedMigrations(stdout: string): string[] {
  const applied: string[] = [];
  for (const line of stdout.split("\n")) {
    const match = line.match(/Applying migration `([^`]+)`/);
    if (match !== null) {
      applied.push(match[1]);
    }
  }
  return applied;
}

export class MigrationRunner {
  private readonly executor: MigrationExecutor;

  static create(): MigrationRunner {
    return new MigrationRunner(new PrismaCliExecutor());
  }

  static createNull(executor: MigrationExecutor): MigrationRunner {
    return new MigrationRunner(executor);
  }

  private constructor(executor: MigrationExecutor) {
    this.executor = executor;
  }

  async runMigrations(): Promise<string[]> {
    try {
      return await this.executor.deploy();
    } catch (cause) {
      throw new MigrationError("migrate deploy", cause);
    }
  }

  async rollbackMigration(): Promise<void> {
    try {
      await this.executor.rollback();
    } catch (cause) {
      throw new MigrationError("migrate rollback", cause);
    }
  }
}

export interface MigrationRunnerOptions {
  appliedMigrations?: string[];
  deployShouldThrow?: boolean;
  rollbackShouldThrow?: boolean;
}

// Embedded stub for offline/test use. Lives in production code, not test files.
export class StubbedMigrationExecutor implements MigrationExecutor {
  readonly appliedMigrations: string[];
  deployCalls = 0;
  rollbackCalls = 0;
  readonly deployShouldThrow: boolean;
  readonly rollbackShouldThrow: boolean;

  constructor(options: MigrationRunnerOptions = {}) {
    this.appliedMigrations = options.appliedMigrations ?? [];
    this.deployShouldThrow = options.deployShouldThrow ?? false;
    this.rollbackShouldThrow = options.rollbackShouldThrow ?? false;
  }

  async deploy(): Promise<string[]> {
    this.deployCalls += 1;
    if (this.deployShouldThrow) {
      throw new Error("prisma migrate deploy failed");
    }
    return [...this.appliedMigrations];
  }

  async rollback(): Promise<void> {
    this.rollbackCalls += 1;
    if (this.rollbackShouldThrow) {
      throw new Error("prisma migrate rollback failed");
    }
  }
}
