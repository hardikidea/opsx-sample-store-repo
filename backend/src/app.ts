import express, { Application, Router } from "express";
import healthRouter from "./routes/health.js";
import { rateLimit } from "./middleware/rate-limit.js";
import { securityHeaders } from "./middleware/security-headers.js";
import { RedisClient } from "./infrastructure/redis.js";
import { Logger } from "./infrastructure/logger.js";

export function errorHandler(logger: Logger) {
  return (
    err: unknown,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction
  ) => {
    logger.error(String(err));
    res.status(500).json({ error: "internal server error" });
  };
}

export function createServer(authRouter?: Router): Application {
  const app = express();
  const redis = RedisClient.createNull();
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
