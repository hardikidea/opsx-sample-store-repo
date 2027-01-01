import express, { Application, Router } from "express";
import healthRouter from "./routes/health.js";
import { rateLimit } from "./middleware/rate-limit.js";
import { securityHeaders } from "./middleware/security-headers.js";
import { RedisClient } from "./infrastructure/redis.js";

export function createServer(authRouter?: Router): Application {
  const app = express();
  const redis = RedisClient.createNull();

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

  app.use(
    (
      err: unknown,
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction
    ) => {
      console.error(err);
      res.status(500).json({ error: "internal server error" });
    }
  );

  return app;
}
