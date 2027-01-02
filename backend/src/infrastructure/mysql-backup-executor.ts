import { execSync } from "child_process";
import * as fs from "fs";
import * as path from "path";
import { Logger } from "./logger.js";

const log = Logger.create();

function timeoutMs(): number | undefined {
  const value = Number(process.env.BACKUP_MYSQL_DUMP_TIMEOUT_MS);
  return Number.isNaN(value) ? undefined : value;
}

export interface DumpArtifact {
  dumpPath: string;
  sizeBytes: number;
}

export interface MysqlBackupExecutor {
  dump(backupId: string): Promise<DumpArtifact>;
  restore(dumpPath: string): Promise<void>;
}

// Shells out to `mysqlpump` against the configured MySQL database (DATABASE_URL)
// and writes the logical dump to a timestamped file on BACKUP_DEST_DIR.
export class MysqlCliExecutor implements MysqlBackupExecutor {
  private readonly _destDir: string;

  constructor(destDir: string) {
    this._destDir = destDir;
  }

  async dump(backupId: string): Promise<DumpArtifact> {
    fs.mkdirSync(this._destDir, { recursive: true });
    const dumpPath = path.join(this._destDir, `${backupId}.sql`);
    const stdout = execSync("mysqlpump --single-transaction --all-databases", {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
      timeout: timeoutMs(),
    }).toString();
    fs.writeFileSync(dumpPath, stdout);
    return { dumpPath, sizeBytes: fs.statSync(dumpPath).size };
  }

  async restore(dumpPath: string): Promise<void> {
    try {
      execSync(`mysql --force < "${dumpPath}"`, {
        stdio: ["ignore", "pipe", "pipe"],
      });
    } catch (error) {
      log.error("mysql restore failed", error);
      throw error;
    }
  }
}

export interface StubbedMysqlExecutorOptions {
  dumpShouldThrow?: boolean;
  restoreShouldThrow?: boolean;
}

// Embedded stub for offline/test use. Lives in production code, not test files.
export class StubbedMysqlExecutor implements MysqlBackupExecutor {
  dumpCalls = 0;
  restoreCalls = 0;
  dumpShouldThrow = false;
  restoreShouldThrow = false;
  lastDumpPath: string | null = null;
  private readonly _destDir: string;

  constructor(destDir: string, options: StubbedMysqlExecutorOptions = {}) {
    this._destDir = destDir;
    this.dumpShouldThrow = options.dumpShouldThrow ?? false;
    this.restoreShouldThrow = options.restoreShouldThrow ?? false;
  }

  async dump(backupId: string): Promise<DumpArtifact> {
    this.dumpCalls += 1;
    if (this.dumpShouldThrow) {
      throw new Error("mysqlpump failed");
    }
    fs.mkdirSync(this._destDir, { recursive: true });
    const dumpPath = path.join(this._destDir, `${backupId}.sql`);
    fs.writeFileSync(dumpPath, "-- stubbed mysql dump\n");
    this.lastDumpPath = dumpPath;
    return { dumpPath, sizeBytes: fs.statSync(dumpPath).size };
  }

  async restore(_dumpPath: string): Promise<void> {
    this.restoreCalls += 1;
    if (this.restoreShouldThrow) {
      throw new Error("mysql restore failed");
    }
  }
}
