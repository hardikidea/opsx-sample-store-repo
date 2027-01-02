import { describe, it, expect, beforeEach, afterEach } from "vitest";
import {
  MysqlBackupExecutor,
  StubbedMysqlExecutor,
  DumpArtifact,
} from "../../infrastructure/mysql-backup-executor.js";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";

describe("StubbedMysqlExecutor", () => {
  let destDir: string;

  beforeEach(() => {
    destDir = fs.mkdtempSync(path.join(os.tmpdir(), "mysql-backup-"));
  });

  afterEach(() => {
    fs.rmSync(destDir, { recursive: true, force: true });
  });

  it("writes a dump file to the destination directory and returns its path and size", async () => {
    const executor: MysqlBackupExecutor = new StubbedMysqlExecutor(destDir);

    const artifact: DumpArtifact = await executor.dump("backup-1");

    expect(artifact.dumpPath).toBe(path.join(destDir, "backup-1.sql"));
    expect(artifact.sizeBytes).toBeGreaterThan(0);
    expect(fs.existsSync(artifact.dumpPath)).toBe(true);
    expect(fs.readFileSync(artifact.dumpPath, "utf8")).toContain("dump");
  });

  it("increments dumpCalls on each dump", async () => {
    const executor = new StubbedMysqlExecutor(destDir);

    await executor.dump("backup-1");
    await executor.dump("backup-2");

    expect(executor.dumpCalls).toBe(2);
  });

  it("throws when the dump is configured to fail", async () => {
    const executor = new StubbedMysqlExecutor(destDir, { dumpShouldThrow: true });

    await expect(executor.dump("backup-1")).rejects.toThrow("mysqlpump failed");
  });

  it("records restore calls and resolves on success", async () => {
    const executor = new StubbedMysqlExecutor(destDir);
    const { dumpPath } = await executor.dump("backup-1");

    await executor.restore(dumpPath);

    expect(executor.restoreCalls).toBe(1);
  });

  it("throws when the restore is configured to fail", async () => {
    const executor = new StubbedMysqlExecutor(destDir, { restoreShouldThrow: true });

    await expect(executor.restore("dump.sql")).rejects.toThrow("mysql restore failed");
  });
});
