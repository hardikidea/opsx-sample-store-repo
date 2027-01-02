import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import {
  MysqlCliExecutor,
  type MysqlBackupExecutor,
} from "../infrastructure/mysql-backup-executor.js";
import {
  RedisCliExecutor,
  type RedisBackupExecutor,
} from "../infrastructure/redis-backup-executor.js";
import { EncryptionManager } from "./encryption-manager.js";
import { Clock } from "../infrastructure/clock.js";
import { Logger } from "../infrastructure/logger.js";

const log = Logger.create();

export interface BackupResult {
  mysqlDumpPath: string;
  redisDumpPath: string;
  encrypted: boolean;
  sizeBytes: number;
  createdAt: string;
}

export interface RestoreResult {
  mysqlVerified: boolean;
  redisVerified: boolean;
  verifiedAt: string;
}

export class BackupRunner {
  private readonly _mysqlExecutor: MysqlBackupExecutor;
  private readonly _redisExecutor: RedisBackupExecutor;
  private readonly _encryptionManager: EncryptionManager;
  private readonly _clock: Clock;
  private readonly _destDir: string;

  static async create(): Promise<BackupRunner> {
    const destDir = process.env.BACKUP_DEST_DIR ?? "backups";
    const redisDataDir = process.env.REDIS_DATA_DIR ?? "/data";
    return new BackupRunner(
      new MysqlCliExecutor(destDir),
      new RedisCliExecutor(destDir, redisDataDir),
      await EncryptionManager.create(),
      Clock.create(),
      destDir,
    );
  }

  static createNull(
    mysqlExecutor: MysqlBackupExecutor,
    redisExecutor: RedisBackupExecutor,
    encryptionManager: EncryptionManager,
    clock: Clock,
    destDir: string,
  ): BackupRunner {
    return new BackupRunner(mysqlExecutor, redisExecutor, encryptionManager, clock, destDir);
  }

  private constructor(
    mysqlExecutor: MysqlBackupExecutor,
    redisExecutor: RedisBackupExecutor,
    encryptionManager: EncryptionManager,
    clock: Clock,
    destDir: string,
  ) {
    this._mysqlExecutor = mysqlExecutor;
    this._redisExecutor = redisExecutor;
    this._encryptionManager = encryptionManager;
    this._clock = clock;
    this._destDir = destDir;
  }

  async runBackup(): Promise<BackupResult> {
    const result: BackupResult = {
      mysqlDumpPath: "",
      redisDumpPath: "",
      encrypted: false,
      sizeBytes: 0,
      createdAt: this._clock.now(),
    };
    const backupId = this._makeBackupId();

    let mysqlSize = 0;
    let mysqlRawPath: string | null = null;
    try {
      const mysqlRaw = await this._mysqlExecutor.dump(backupId);
      mysqlRawPath = mysqlRaw.dumpPath;
      const plaintext = fs.readFileSync(mysqlRaw.dumpPath, "utf8");
      const ciphertext = await this._encryptionManager.encrypt(plaintext);
      const encPath = `${mysqlRaw.dumpPath}.enc`;
      fs.writeFileSync(encPath, ciphertext);
      fs.unlinkSync(mysqlRaw.dumpPath);
      mysqlRawPath = null;
      result.mysqlDumpPath = encPath;
      mysqlSize = fs.statSync(encPath).size;
    } catch (error) {
      // Never leave a plaintext dump on disk when encryption fails.
      if (mysqlRawPath !== null) {
        try {
          fs.unlinkSync(mysqlRawPath);
        } catch {
          // ignore cleanup errors
        }
      }
      log.error("mysql backup failed", error);
    }

    let redisSize = 0;
    let redisRawPath: string | null = null;
    try {
      const redisRaw = await this._redisExecutor.backup(backupId);
      redisRawPath = redisRaw.dumpPath;
      const plaintext = fs.readFileSync(redisRaw.dumpPath, "utf8");
      const ciphertext = await this._encryptionManager.encrypt(plaintext);
      const encPath = `${redisRaw.dumpPath}.enc`;
      fs.writeFileSync(encPath, ciphertext);
      fs.unlinkSync(redisRaw.dumpPath);
      redisRawPath = null;
      result.redisDumpPath = encPath;
      redisSize = fs.statSync(encPath).size;
    } catch (error) {
      if (redisRawPath !== null) {
        try {
          fs.unlinkSync(redisRawPath);
        } catch {
          // ignore cleanup errors
        }
      }
      log.error("redis backup failed", error);
    }

    result.encrypted = result.mysqlDumpPath !== "" && result.redisDumpPath !== "";
    result.sizeBytes = mysqlSize + redisSize;
    return result;
  }

  async runRestore(backupId: string): Promise<RestoreResult> {
    const result: RestoreResult = {
      mysqlVerified: false,
      redisVerified: false,
      verifiedAt: this._clock.now(),
    };

    await this._restoreMysql(backupId, result);
    await this._restoreRedis(backupId, result);

    return result;
  }

  private async _restoreMysql(backupId: string, result: RestoreResult): Promise<void> {
    const tempPath = path.join(os.tmpdir(), `restore-${backupId}.mysql.sql`);
    try {
      const encPath = path.join(this._destDir, `${backupId}.sql.enc`);
      const ciphertext = fs.readFileSync(encPath, "utf8");
      const plaintext = await this._encryptionManager.decrypt(ciphertext);
      fs.writeFileSync(tempPath, plaintext);
      await this._mysqlExecutor.restore(tempPath);
      result.mysqlVerified = true;
    } catch (error) {
      log.error("mysql restore failed", error);
    } finally {
      try {
        fs.unlinkSync(tempPath);
      } catch {
        // ignore cleanup errors
      }
    }
  }

  private async _restoreRedis(backupId: string, result: RestoreResult): Promise<void> {
    const tempPath = path.join(os.tmpdir(), `restore-${backupId}.redis.rdb`);
    try {
      const encPath = path.join(this._destDir, `${backupId}.rdb.enc`);
      const ciphertext = fs.readFileSync(encPath, "utf8");
      const plaintext = await this._encryptionManager.decrypt(ciphertext);
      fs.writeFileSync(tempPath, plaintext);
      await this._redisExecutor.restore(tempPath);
      result.redisVerified = true;
    } catch (error) {
      log.error("redis restore failed", error);
    } finally {
      try {
        fs.unlinkSync(tempPath);
      } catch {
        // ignore cleanup errors
      }
    }
  }

  private _makeBackupId(): string {
    return new Date().toISOString().replace(/[:.-]/g, "");
  }
}
