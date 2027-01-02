import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { handleCommand } from "../../backup/backup-cli.js";
import { BackupRunner } from "../../backup/backup-runner.js";
import { StubbedMysqlExecutor } from "../../infrastructure/mysql-backup-executor.js";
import { StubbedRedisExecutor } from "../../infrastructure/redis-backup-executor.js";
import { EncryptionManager } from "../../backup/encryption-manager.js";
import { Clock } from "../../infrastructure/clock.js";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";

interface Stubs {
  mysqlDumpShouldThrow?: boolean;
  redisBackupShouldThrow?: boolean;
}

function makeRunner(destDir: string, options: Stubs = {}) {
  const clock = Clock.createNull("2027-01-02T12:00:00.000Z");
  const encryption = EncryptionManager.createNull("0123456789abcdef0123456789abcdef");
  const mysql = new StubbedMysqlExecutor(destDir, {
    dumpShouldThrow: options.mysqlDumpShouldThrow,
  });
  const redis = new StubbedRedisExecutor(destDir, {
    backupShouldThrow: options.redisBackupShouldThrow,
  });
  return BackupRunner.createNull(mysql, redis, encryption, clock, destDir);
}

describe("backup CLI", () => {
  let destDir: string;

  beforeEach(() => {
    destDir = fs.mkdtempSync(path.join(os.tmpdir(), "backup-cli-"));
  });

  afterEach(() => {
    fs.rmSync(destDir, { recursive: true, force: true });
  });

  it("db:backup exits 0 when both stores back up", async () => {
    const runner = makeRunner(destDir);

    const code = await handleCommand(["db:backup"], runner);

    expect(code).toBe(0);
  });

  it("db:backup exits non-zero when backup is not fully encrypted", async () => {
    const runner = makeRunner(destDir, { mysqlDumpShouldThrow: true });

    const code = await handleCommand(["db:backup"], runner);

    expect(code).not.toBe(0);
  });

  it("db:restore exits 0 when both stores verify", async () => {
    const runner = makeRunner(destDir);
    const encryption = EncryptionManager.createNull("0123456789abcdef0123456789abcdef");
    const backupId = "cli-backup";
    const mysqlCipher = await encryption.encrypt("-- mysql dump");
    const redisCipher = await encryption.encrypt("-- redis rdb");
    fs.writeFileSync(path.join(destDir, `${backupId}.sql.enc`), mysqlCipher);
    fs.writeFileSync(path.join(destDir, `${backupId}.rdb.enc`), redisCipher);

    const code = await handleCommand(["db:restore", backupId], runner);

    expect(code).toBe(0);
  });

  it("db:restore exits non-zero when mysql verification fails", async () => {
    const runner = makeRunner(destDir);
    const encryption = EncryptionManager.createNull("0123456789abcdef0123456789abcdef");
    const backupId = "partial-fail";
    const redisCipher = await encryption.encrypt("-- redis rdb");
    fs.writeFileSync(path.join(destDir, `${backupId}.rdb.enc`), redisCipher);

    const code = await handleCommand(["db:restore", backupId], runner);

    expect(code).not.toBe(0);
  });

  it("db:restore requires a backupId", async () => {
    const runner = makeRunner(destDir);

    await expect(handleCommand(["db:restore"], runner)).rejects.toThrow("backupId");
  });

  it("unknown command throws", async () => {
    const runner = makeRunner(destDir);

    await expect(handleCommand(["db:unknown"], runner)).rejects.toThrow("unknown command");
  });
});
