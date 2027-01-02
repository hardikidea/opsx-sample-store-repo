import { describe, it, expect, beforeEach, afterEach } from "vitest";
import {
  BackupRunner,
  type BackupResult,
  type RestoreResult,
} from "../../backup/backup-runner.js";
import { StubbedMysqlExecutor } from "../../infrastructure/mysql-backup-executor.js";
import { StubbedRedisExecutor } from "../../infrastructure/redis-backup-executor.js";
import { EncryptionManager } from "../../backup/encryption-manager.js";
import { Clock } from "../../infrastructure/clock.js";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";

const SECRET_KEY = "0123456789abcdef0123456789abcdef";
const NOW = "2027-01-02T12:00:00.000Z";

interface MakeRunnerOptions {
  encryptShouldThrow?: boolean;
}

function makeRunner(destDir: string, options: MakeRunnerOptions = {}) {
  const clock = Clock.createNull(NOW);
  const encryption = EncryptionManager.createNull(SECRET_KEY, {
    encryptShouldThrow: options.encryptShouldThrow,
  });
  const mysql = new StubbedMysqlExecutor(destDir);
  const redis = new StubbedRedisExecutor(destDir);
  const runner = BackupRunner.createNull(mysql, redis, encryption, clock, destDir);
  return { runner, mysql, redis, clock, encryption };
}

function listRawFiles(destDir: string): string[] {
  return fs.readdirSync(destDir).filter((name) => name.endsWith(".sql") || name.endsWith(".rdb"));
}

describe("BackupRunner.runBackup", () => {
  let destDir: string;

  beforeEach(() => {
    destDir = fs.mkdtempSync(path.join(os.tmpdir(), "backup-runner-"));
  });

  afterEach(() => {
    fs.rmSync(destDir, { recursive: true, force: true });
  });

  it("backs up mysql and redis, encrypts both artifacts, and returns the result", async () => {
    const { runner, encryption } = makeRunner(destDir);

    const result: BackupResult = await runner.runBackup();

    expect(result.encrypted).toBe(true);
    expect(result.mysqlDumpPath).toMatch(/\.sql\.enc$/);
    expect(result.redisDumpPath).toMatch(/\.rdb\.enc$/);
    expect(result.createdAt).toBe(NOW);
    expect(result.sizeBytes).toBeGreaterThan(0);
    expect(fs.existsSync(result.mysqlDumpPath)).toBe(true);
    expect(fs.existsSync(result.redisDumpPath)).toBe(true);
    expect(listRawFiles(destDir)).toEqual([]);
    // encrypted artifacts decrypt back to the stubbed dump content
    expect(await encryption.decrypt(fs.readFileSync(result.mysqlDumpPath, "utf8"))).toBe(
      "-- stubbed mysql dump\n",
    );
    expect(await encryption.decrypt(fs.readFileSync(result.redisDumpPath, "utf8"))).toBe(
      "-- stubbed redis rdb\n",
    );
  });

  it("stays fail-open when the mysql backup fails", async () => {
    const { runner, mysql } = makeRunner(destDir);
    mysql.dumpShouldThrow = true;

    const result: BackupResult = await runner.runBackup();

    expect(result.mysqlDumpPath).toBe("");
    expect(result.encrypted).toBe(false);
    expect(result.redisDumpPath).toMatch(/\.rdb\.enc$/);
    expect(fs.existsSync(result.redisDumpPath)).toBe(true);
    expect(listRawFiles(destDir)).toEqual([]);
  });

  it("stays fail-open when the redis backup fails", async () => {
    const { runner, redis } = makeRunner(destDir);
    redis.backupShouldThrow = true;

    const result: BackupResult = await runner.runBackup();

    expect(result.redisDumpPath).toBe("");
    expect(result.encrypted).toBe(false);
    expect(result.mysqlDumpPath).toMatch(/\.sql\.enc$/);
    expect(fs.existsSync(result.mysqlDumpPath)).toBe(true);
    expect(listRawFiles(destDir)).toEqual([]);
  });

  it("stays fail-open and returns an empty result when both stores fail", async () => {
    const { runner, mysql, redis } = makeRunner(destDir);
    mysql.dumpShouldThrow = true;
    redis.backupShouldThrow = true;

    const result: BackupResult = await runner.runBackup();

    expect(result.mysqlDumpPath).toBe("");
    expect(result.redisDumpPath).toBe("");
    expect(result.encrypted).toBe(false);
    expect(result.sizeBytes).toBe(0);
    expect(listRawFiles(destDir)).toEqual([]);
  });

  it("stays fail-open when encryption fails after a successful dump", async () => {
    const { runner } = makeRunner(destDir, { encryptShouldThrow: true });

    const result: BackupResult = await runner.runBackup();

    expect(result.mysqlDumpPath).toBe("");
    expect(result.redisDumpPath).toBe("");
    expect(result.encrypted).toBe(false);
    expect(result.sizeBytes).toBe(0);
    // No plaintext dump may be left on disk when encryption fails.
    expect(listRawFiles(destDir)).toEqual([]);
  });
});

describe("BackupRunner.runRestore", () => {
  let destDir: string;

  beforeEach(() => {
    destDir = fs.mkdtempSync(path.join(os.tmpdir(), "backup-runner-restore-"));
  });

  afterEach(() => {
    fs.rmSync(destDir, { recursive: true, force: true });
  });

  async function seedArtifacts(
    encryption: EncryptionManager,
    destDir: string,
    backupId: string,
    withMysql = true,
    withRedis = true,
  ) {
    if (withMysql) {
      const cipher = await encryption.encrypt("-- mysql dump");
      fs.writeFileSync(path.join(destDir, `${backupId}.sql.enc`), cipher);
    }
    if (withRedis) {
      const cipher = await encryption.encrypt("-- redis rdb");
      fs.writeFileSync(path.join(destDir, `${backupId}.rdb.enc`), cipher);
    }
  }

  it("restores and verifies both stores from encrypted artifacts", async () => {
    const { runner, mysql, redis, encryption } = makeRunner(destDir);
    const backupId = "test-backup";
    await seedArtifacts(encryption, destDir, backupId);

    const result: RestoreResult = await runner.runRestore(backupId);

    expect(result.mysqlVerified).toBe(true);
    expect(result.redisVerified).toBe(true);
    expect(result.verifiedAt).toBe(NOW);
    expect(mysql.restoreCalls).toBe(1);
    expect(redis.restoreCalls).toBe(1);
  });

  it("stays fail-open when the mysql artifact cannot be decrypted", async () => {
    const { runner, mysql, redis, encryption } = makeRunner(destDir);
    const backupId = "test-backup";
    fs.writeFileSync(path.join(destDir, `${backupId}.sql.enc`), "not-valid-ciphertext");
    await seedArtifacts(encryption, destDir, backupId, false, true);

    const result: RestoreResult = await runner.runRestore(backupId);

    expect(result.mysqlVerified).toBe(false);
    expect(result.redisVerified).toBe(true);
    expect(redis.restoreCalls).toBe(1);
    expect(mysql.restoreCalls).toBe(0);
  });

  it("stays fail-open when the restore executor throws", async () => {
    const { runner, mysql, encryption } = makeRunner(destDir);
    const backupId = "test-backup";
    mysql.restoreShouldThrow = true;
    await seedArtifacts(encryption, destDir, backupId);

    const result: RestoreResult = await runner.runRestore(backupId);

    expect(result.mysqlVerified).toBe(false);
    expect(result.redisVerified).toBe(true);
    expect(mysql.restoreCalls).toBe(1);
  });
});
