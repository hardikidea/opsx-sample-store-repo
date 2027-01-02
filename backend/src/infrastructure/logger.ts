import winston from "winston";
import DailyRotateFile from "winston-daily-rotate-file";
import * as fs from "fs";
import * as path from "path";

export class Logger {
  private constructor(
    private readonly _error: (msg: string, ...meta: unknown[]) => void,
    private readonly _warn: (msg: string, ...meta: unknown[]) => void,
    private readonly _info: (msg: string, ...meta: unknown[]) => void
  ) {}

  static create(): Logger {
    const logDir = path.join(process.cwd(), "logs");
    if (!fs.existsSync(logDir)) {
      fs.mkdirSync(logDir, { recursive: true });
    }

    const winstonLogger = winston.createLogger({
      level: "info",
      format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.json()
      ),
      transports: [
        new winston.transports.Console({
          format: winston.format.combine(
            winston.format.colorize(),
            winston.format.simple()
          ),
        }),
        new DailyRotateFile({
          filename: path.join(logDir, "app.log"),
          maxSize: "20m",
          maxFiles: "14d",
        }),
      ],
    });

    return new Logger(
      (msg, ...meta) => winstonLogger.error(msg, ...meta),
      (msg, ...meta) => winstonLogger.warn(msg, ...meta),
      (msg, ...meta) => winstonLogger.info(msg, ...meta)
    );
  }

  static createNull(): Logger {
    return new Logger(() => {}, () => {}, () => {});
  }

  error(message: string, ...meta: unknown[]): void {
    this._error(message, ...meta);
  }

  warn(message: string, ...meta: unknown[]): void {
    this._warn(message, ...meta);
  }

  info(message: string, ...meta: unknown[]): void {
    this._info(message, ...meta);
  }
}
