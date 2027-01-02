import { BackupRunner } from "./backup-runner.js";

export async function handleCommand(
  args: string[],
  runner: BackupRunner,
): Promise<number> {
  const command = args[0];

  if (command === "db:backup") {
    const result = await runner.runBackup();
    if (!result.encrypted) {
      console.error("db:backup completed with errors; not all artifacts were encrypted");
      return 1;
    }
    return 0;
  }

  if (command === "db:restore") {
    const backupId = args[1];
    if (!backupId) {
      throw new Error("db:restore requires a backupId argument");
    }
    const result = await runner.runRestore(backupId);
    if (!result.mysqlVerified || !result.redisVerified) {
      return 1;
    }
    return 0;
  }

  throw new Error(`unknown command: ${command}`);
}
