import express, { Application, Router } from "express";
import healthRouter from "./routes/health.js";
import { rateLimit } from "./middleware/rate-limit.js";
import { securityHeaders } from "./middleware/security-headers.js";
import { RedisClient } from "./infrastructure/redis.js";
import { Logger } from "./infrastructure/logger.js";
import { AppError } from "./errors/app-error.js";

export function errorHandler(logger: Logger) {
  return (
    err: unknown,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction
  ) => {
    if (err instanceof AppError) {
      logger.warn(err.message, { code: err.code, statusCode: err.statusCode });
      const body: { error: string; code: string; details?: unknown } = {
        error: err.message,
        code: err.code,
      };
      if ("details" in err && err.details) {
        body.details = err.details;
      }
      res.status(err.statusCode).json(body);
      return;
    }

    logger.error(String(err));
    res.status(500).json({ error: "internal server error", code: "INTERNAL_ERROR" });
  };
}

export function createServer(
  authRouter?: Router,
  redis: RedisClient = RedisClient.createNull()
): Application {
  const app = express();
  const logger = Logger.create();

  app.use(securityHeaders());

  app.use(express.json());

  app.use(rateLimit(redis));

  app.get("/", (_req, res) => {
    res.json({ name: "opsx-sample-store-repo", service: "backend" });
  });

  app.use("/health", healthRouter);

  if (authRouter) {
    app.use("/auth", authRouter);
  }

  app.use(errorHandler(logger));

  return app;
}
