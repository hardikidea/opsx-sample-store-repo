import { execSync } from "child_process";
import * as fs from "fs";
import * as path from "path";
import { Logger } from "./logger.js";
import { type DumpArtifact } from "./mysql-backup-executor.js";

export type { DumpArtifact };

const log = Logger.create();

function timeoutMs(): number | undefined {
  const value = Number(process.env.BACKUP_REDIS_TIMEOUT_MS);
  return Number.isNaN(value) ? undefined : value;
}

export interface RedisBackupExecutor {
  backup(backupId: string): Promise<DumpArtifact>;
  restore(rdbPath: string): Promise<void>;
}

// Shells out to `redis-cli BGSAVE` and copies the resulting `dump.rdb` from the
// redis_data volume to a timestamped file on BACKUP_DEST_DIR.
export class RedisCliExecutor implements RedisBackupExecutor {
  private readonly _destDir: string;
  private readonly _redisDataDir: string;

  constructor(destDir: string, redisDataDir: string) {
    this._destDir = destDir;
    this._redisDataDir = redisDataDir;
  }

  async backup(backupId: string): Promise<DumpArtifact> {
    fs.mkdirSync(this._destDir, { recursive: true });
    execSync("redis-cli BGSAVE", {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
      timeout: timeoutMs(),
    });
    const rdbPath = path.join(this._redisDataDir, "dump.rdb");
    const destPath = path.join(this._destDir, `${backupId}.rdb`);
    fs.copyFileSync(rdbPath, destPath);
    return { dumpPath: destPath, sizeBytes: fs.statSync(destPath).size };
  }

  async restore(rdbPath: string): Promise<void> {
    try {
      const restoreDir = path.join(this._destDir, "restore");
      fs.mkdirSync(restoreDir, { recursive: true });
      fs.copyFileSync(rdbPath, path.join(restoreDir, "dump.rdb"));
    } catch (error) {
      log.error("redis restore failed", error);
      throw error;
    }
  }
}

// Embedded stub for offline/test use. Lives in production code, not test files.
export class StubbedRedisExecutor implements RedisBackupExecutor {
  backupCalls = 0;
  restoreCalls = 0;
  backupShouldThrow = false;
  restoreShouldThrow = false;
  private readonly _destDir: string;

  constructor(destDir: string, options: StubbedRedisExecutorOptions = {}) {
    this._destDir = destDir;
    this.backupShouldThrow = options.backupShouldThrow ?? false;
    this.restoreShouldThrow = options.restoreShouldThrow ?? false;
  }

  async backup(backupId: string): Promise<DumpArtifact> {
    this.backupCalls += 1;
    if (this.backupShouldThrow) {
      throw new Error("BGSAVE failed");
    }
    fs.mkdirSync(this._destDir, { recursive: true });
    const dumpPath = path.join(this._destDir, `${backupId}.rdb`);
    fs.writeFileSync(dumpPath, "-- stubbed redis rdb\n");
    return { dumpPath, sizeBytes: fs.statSync(dumpPath).size };
  }

  async restore(_rdbPath: string): Promise<void> {
    this.restoreCalls += 1;
    if (this.restoreShouldThrow) {
      throw new Error("redis restore failed");
    }
  }
}

export interface StubbedRedisExecutorOptions {
  backupShouldThrow?: boolean;
  restoreShouldThrow?: boolean;
}
