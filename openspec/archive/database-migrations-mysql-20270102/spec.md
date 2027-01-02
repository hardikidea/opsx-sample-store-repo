# Spec: Database migrations — migration tooling for MySQL

## Status
specified

## Source
- proposal.md: openspec/changes/database-migrations-mysql-20270102/proposal.md

## Contracts

### Migration runner
interface MigrationRunner {
  // Applies all pending migrations against the configured MySQL database.
  // Returns the list of applied migration names. Throws MigrationError on failure.
  runMigrations(): Promise<string[]>;
  // Reverts the most recently applied migration.
  // Throws MigrationError if no migration exists or rollback fails.
  rollbackMigration(): Promise<void>;
}

// Migration error carrying the failed migration name and underlying cause.
class MigrationError extends Error {
  readonly migrationName: string;
  readonly cause: unknown;
}

// Seed result reporting which defaults were ensured.
interface SeedResult {
  roles: string[];      // role names ensured
  permissions: string[]; // permission keys ensured
}

// Idempotent seed of default roles and permissions.
interface SeedRunner {
  // Ensures default roles and permissions exist; no-ops if already present.
  // Returns the set of role names and permission keys ensured.
  seedDefaults(): Promise<SeedResult>;
}

// Startup bootstrap: migrate then seed; fail fast on migration failure.
interface DatabaseBootstrap {
  // Runs runMigrations() then seedDefaults(). Exits non-zero (process exit)
  // if runMigrations() throws; does not start the HTTP server on failure.
  bootstrap(): Promise<void>;
}

// Configuration read from environment at startup.
interface DatabaseConfig {
  databaseUrl: string; // DATABASE_URL, required at startup
}
