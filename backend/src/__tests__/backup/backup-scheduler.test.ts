import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { BackupScheduler } from "../../backup/backup-scheduler.js";
import { BackupRunner, type BackupResult } from "../../backup/backup-runner.js";
import { StubbedMysqlExecutor } from "../../infrastructure/mysql-backup-executor.js";
import { StubbedRedisExecutor } from "../../infrastructure/redis-backup-executor.js";
import { EncryptionManager } from "../../backup/encryption-manager.js";
import { Clock } from "../../infrastructure/clock.js";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";

function makeScheduler(destDir: string) {
  const clock = Clock.createNull("2027-01-02T12:00:00.000Z");
  const encryption = EncryptionManager.createNull("0123456789abcdef0123456789abcdef");
  const mysql = new StubbedMysqlExecutor(destDir);
  const redis = new StubbedRedisExecutor(destDir);
  const runner = BackupRunner.createNull(mysql, redis, encryption, clock, destDir);
  return { scheduler: BackupScheduler.createNull(runner), runner };
}

describe("BackupScheduler", () => {
  let destDir: string;

  beforeEach(() => {
    destDir = fs.mkdtempSync(path.join(os.tmpdir(), "backup-scheduler-"));
  });

  afterEach(() => {
    fs.rmSync(destDir, { recursive: true, force: true });
  });

  it("runOnDemand delegates to the runner and returns its result", async () => {
    const { scheduler, runner } = makeScheduler(destDir);
    const expected: BackupResult = {
      mysqlDumpPath: "/x/a.sql.enc",
      redisDumpPath: "/x/b.rdb.enc",
      encrypted: true,
      sizeBytes: 123,
      createdAt: "2027-01-02T12:00:00.000Z",
    };
    vi.spyOn(runner, "runBackup").mockResolvedValue(expected);

    const result = await scheduler.runOnDemand();

    expect(result).toBe(expected);
    expect(runner.runBackup).toHaveBeenCalledTimes(1);
  });

  it("schedule accepts a standard cron expression", async () => {
    const { scheduler } = makeScheduler(destDir);

    await expect(scheduler.schedule("0 2 * * *")).resolves.toBeUndefined();
    expect(scheduler.scheduledExpression()).toBe("0 2 * * *");
  });

  it("schedule accepts step values and ranges", async () => {
    const { scheduler } = makeScheduler(destDir);

    await expect(scheduler.schedule("*/15 0 * * 1-5")).resolves.toBeUndefined();
    expect(scheduler.scheduledExpression()).toBe("*/15 0 * * 1-5");
  });

  it("schedule accepts a single value", async () => {
    const { scheduler } = makeScheduler(destDir);

    await expect(scheduler.schedule("0 0 1 1 *")).resolves.toBeUndefined();
    expect(scheduler.scheduledExpression()).toBe("0 0 1 1 *");
  });

  it("schedule rejects expressions with the wrong number of fields", async () => {
    const { scheduler } = makeScheduler(destDir);

    await expect(scheduler.schedule("* * *")).rejects.toThrow("invalid cron expression");
    await expect(
      scheduler.schedule("* * * * * *"),
    ).rejects.toThrow("invalid cron expression");
  });

  it("schedule rejects out-of-range fields", async () => {
    const { scheduler } = makeScheduler(destDir);

    await expect(scheduler.schedule("60 * * * *")).rejects.toThrow();
    await expect(scheduler.schedule("* 25 * * *")).rejects.toThrow();
    await expect(scheduler.schedule("* * 32 * *")).rejects.toThrow();
    await expect(scheduler.schedule("* * * 13 *")).rejects.toThrow();
    await expect(scheduler.schedule("* * * * 8")).rejects.toThrow();
  });

  it("schedule rejects non-numeric fields", async () => {
    const { scheduler } = makeScheduler(destDir);

    await expect(scheduler.schedule("abc * * * *")).rejects.toThrow();
    await expect(scheduler.schedule("* * * * *")).resolves.toBeUndefined();
  });

  it("schedule accepts each field at its minimum", async () => {
    const { scheduler } = makeScheduler(destDir);

    await expect(scheduler.schedule("0 0 1 1 0")).resolves.toBeUndefined();
    expect(scheduler.scheduledExpression()).toBe("0 0 1 1 0");
  });

  it("schedule accepts each field at its maximum", async () => {
    const { scheduler } = makeScheduler(destDir);

    await expect(scheduler.schedule("59 23 31 12 6")).resolves.toBeUndefined();
    expect(scheduler.scheduledExpression()).toBe("59 23 31 12 6");
  });

  it("schedule accepts min==max ranges for each field", async () => {
    const { scheduler } = makeScheduler(destDir);

    await expect(scheduler.schedule("0-0 0-0 1-1 1-1 0-0")).resolves.toBeUndefined();
    expect(scheduler.scheduledExpression()).toBe("0-0 0-0 1-1 1-1 0-0");
  });

  it("schedule accepts max==max ranges for each field", async () => {
    const { scheduler } = makeScheduler(destDir);

    await expect(scheduler.schedule("59-59 23-23 31-31 12-12 6-6")).resolves.toBeUndefined();
    expect(scheduler.scheduledExpression()).toBe("59-59 23-23 31-31 12-12 6-6");
  });

  it("schedule accepts a step of one", async () => {
    const { scheduler } = makeScheduler(destDir);

    await expect(scheduler.schedule("*/1 * * * *")).resolves.toBeUndefined();
    expect(scheduler.scheduledExpression()).toBe("*/1 * * * *");
  });

  it("schedule rejects step of zero", async () => {
    const { scheduler } = makeScheduler(destDir);

    await expect(scheduler.schedule("*/0 * * * *")).rejects.toThrow();
  });

  it("schedule rejects out-of-range boundary values", async () => {
    const { scheduler } = makeScheduler(destDir);

    await expect(scheduler.schedule("* * * * *")).resolves.toBeUndefined();
    await expect(scheduler.schedule("60 * * * *")).rejects.toThrow();
    await expect(scheduler.schedule("* 24 * * *")).rejects.toThrow();
    await expect(scheduler.schedule("* * 0 * *")).rejects.toThrow();
    await expect(scheduler.schedule("* * * 0 *")).rejects.toThrow();
    await expect(scheduler.schedule("* * * * 7")).rejects.toThrow();
  });

  it("schedule rejects a range where low exceeds high", async () => {
    const { scheduler } = makeScheduler(destDir);

    await expect(scheduler.schedule("* * 5-1 * *")).rejects.toThrow();
    await expect(scheduler.schedule("* * * 12-1 *")).rejects.toThrow();
  });

  it("scheduledExpression returns null before any schedule", () => {
    const { scheduler } = makeScheduler(destDir);

    expect(scheduler.scheduledExpression()).toBeNull();
  });
});
