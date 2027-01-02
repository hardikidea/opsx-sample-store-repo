# Spec: Structured logging — replace console.* with winston

## Status
specified

## Source
- proposal.md: openspec/changes/structured-logging-winston-20270102/proposal.md

## Contracts

### Logger interface
interface Logger {
  error(message: string, ...meta: unknown[]): void;
  warn(message: string, ...meta: unknown[]): void;
  info(message: string, ...meta: unknown[]): void;
}

// Nullable logger used in production code and tests; never throws.
interface NullableLogger {
  create(client: Logger): Logger;
  createNull(): Logger;
}

// Concrete winston-backed logger.
class Logger implements NullableLogger {
  // Builds a logger writing to console (stdout/stderr) and a rotating file
  // (logs/app.log, maxSize 20m, maxFiles 14d) via winston + winston-daily-rotate-file.
  static create(): Logger;
  // Returns a no-op Logger stub (all methods no-ops) for tests and offline use.
  static createNull(): Logger;
}
