import { describe, it, expect, beforeEach, afterEach } from "vitest";
import {
  RedisBackupExecutor,
  StubbedRedisExecutor,
  DumpArtifact,
} from "../../infrastructure/redis-backup-executor.js";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";

describe("StubbedRedisExecutor", () => {
  let destDir: string;

  beforeEach(() => {
    destDir = fs.mkdtempSync(path.join(os.tmpdir(), "redis-backup-"));
  });

  afterEach(() => {
    fs.rmSync(destDir, { recursive: true, force: true });
  });

  it("writes an RDB copy to the destination directory and returns its path and size", async () => {
    const executor: RedisBackupExecutor = new StubbedRedisExecutor(destDir);

    const artifact: DumpArtifact = await executor.backup("backup-1");

    expect(artifact.dumpPath).toBe(path.join(destDir, "backup-1.rdb"));
    expect(artifact.sizeBytes).toBeGreaterThan(0);
    expect(fs.existsSync(artifact.dumpPath)).toBe(true);
    expect(fs.readFileSync(artifact.dumpPath, "utf8")).toContain("rdb");
  });

  it("increments backupCalls on each backup", async () => {
    const executor = new StubbedRedisExecutor(destDir);

    await executor.backup("backup-1");
    await executor.backup("backup-2");

    expect(executor.backupCalls).toBe(2);
  });

  it("throws when the backup is configured to fail", async () => {
    const executor = new StubbedRedisExecutor(destDir, { backupShouldThrow: true });

    await expect(executor.backup("backup-1")).rejects.toThrow("BGSAVE failed");
  });

  it("records restore calls and resolves on success", async () => {
    const executor = new StubbedRedisExecutor(destDir);
    const { dumpPath } = await executor.backup("backup-1");

    await executor.restore(dumpPath);

    expect(executor.restoreCalls).toBe(1);
  });

  it("throws when the restore is configured to fail", async () => {
    const executor = new StubbedRedisExecutor(destDir, { restoreShouldThrow: true });

    await expect(executor.restore("dump.rdb")).rejects.toThrow("redis restore failed");
  });
});
