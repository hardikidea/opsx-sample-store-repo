import { BackupRunner, type BackupResult } from "./backup-runner.js";

function isValidCron(expression: string): boolean {
  const parts = expression.trim().split(/\s+/);
  if (parts.length !== 5) {
    return false;
  }
  const ranges: Array<{ min: number; max: number }> = [
    { min: 0, max: 59 },
    { min: 0, max: 23 },
    { min: 1, max: 31 },
    { min: 1, max: 12 },
    { min: 0, max: 6 },
  ];
  for (let index = 0; index < 5; index += 1) {
    const part = parts[index];
    const range = ranges[index];
    if (part === undefined || range === undefined) {
      return false;
    }
    if (!isValidCronField(part, range.min, range.max)) {
      return false;
    }
  }
  return true;
}

function isValidCronField(part: string, min: number, max: number): boolean {
  for (const token of part.split(",")) {
    if (token === "*") {
      continue;
    }
    if (token.startsWith("*/")) {
      const step = Number(token.slice(2));
      if (!Number.isInteger(step) || step < 1) {
        return false;
      }
      continue;
    }
    if (token.includes("-")) {
      const split = token.split("-");
      const low = Number(split[0]);
      const high = Number(split[1]);
      if (
        !Number.isInteger(low) ||
        !Number.isInteger(high) ||
        low < min ||
        high > max ||
        low > high
      ) {
        return false;
      }
      continue;
    }
    const value = Number(token);
    if (!Number.isInteger(value) || value < min || value > max) {
      return false;
    }
  }
  return true;
}

export class BackupScheduler {
  private readonly _runner: BackupRunner;
  private _scheduledExpression: string | null = null;

  private constructor(runner: BackupRunner) {
    this._runner = runner;
  }

  static create(runner: BackupRunner): BackupScheduler {
    return new BackupScheduler(runner);
  }

  static createNull(runner: BackupRunner): BackupScheduler {
    return new BackupScheduler(runner);
  }

  async runOnDemand(): Promise<BackupResult> {
    return this._runner.runBackup();
  }

  async schedule(cronExpression: string): Promise<void> {
    if (!isValidCron(cronExpression)) {
      throw new Error(`invalid cron expression: ${cronExpression}`);
    }
    this._scheduledExpression = cronExpression;
  }

  scheduledExpression(): string | null {
    return this._scheduledExpression;
  }
}
