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
    let fileTransport: DailyRotateFile | null = null;
    try {
      const logDir = path.join(process.cwd(), "logs");
      if (!fs.existsSync(logDir)) {
        fs.mkdirSync(logDir, { recursive: true });
      }
      fileTransport = new DailyRotateFile({
        filename: path.join(logDir, "app.log"),
        maxSize: "20m",
        maxFiles: "14d",
      });
    } catch {
      // fall back to console-only if file transport can't be created
    }

    const transports: winston.transport[] = [
      new winston.transports.Console({
        format: winston.format.combine(
          winston.format.colorize(),
          winston.format.simple()
        ),
      }),
    ];
    if (fileTransport) {
      transports.push(fileTransport);
    }

    const winstonLogger = winston.createLogger({
      level: "info",
      format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.json()
      ),
      transports,
    });

    return new Logger(
      (msg, ...meta: unknown[]) => {
        try {
          winstonLogger.error(msg, ...meta);
        } catch {
          // logging must never throw
        }
      },
      (msg, ...meta: unknown[]) => {
        try {
          winstonLogger.warn(msg, ...meta);
        } catch {
          // logging must never throw
        }
      },
      (msg, ...meta: unknown[]) => {
        try {
          winstonLogger.info(msg, ...meta);
        } catch {
          // logging must never throw
        }
      }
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
