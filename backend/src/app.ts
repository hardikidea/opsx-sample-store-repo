import express, { Application } from "express";
import healthRouter from "./routes/health.js";

export function createServer(): Application {
  const app = express();

  app.use(express.json());

  app.get("/", (_req, res) => {
    res.json({ name: "opsx-sample-store-repo", service: "backend" });
  });

  app.use("/health", healthRouter);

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
