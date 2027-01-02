import { createServer } from "./app.js";
import { Application } from "express";
import { DatabaseBootstrap } from "./db/database-bootstrap.js";
import { HttpsGuard } from "./https-guard.js";
import { SecretsManagerClient } from "@aws-sdk/client-secrets-manager";
import { SecretProvider } from "./secrets/secret-provider.js";
import { StartupLoader } from "./secrets/startup-loader.js";
import { Logger } from "./infrastructure/logger.js";

export function createLogMessage(port: number): string {
  return `backend listening on http://localhost:${port}`;
}

export async function bootstrap(logger?: Logger): Promise<Application> {
  const log = logger ?? Logger.create();
  const PORT = Number(process.env.PORT) || 3000;

  HttpsGuard.create().ensure();

  const client = new SecretsManagerClient({ region: process.env.AWS_REGION ?? "us-east-1" });
  const provider = new SecretProvider(client);
  const loader = new StartupLoader(provider);

  await loader.loadSecrets();
  await DatabaseBootstrap.create().bootstrap();

  const server = createServer();

  server.listen(PORT, () => {
    log.info(createLogMessage(PORT));
  });

  return server;
}

const isTest = process.env.VITEST === "true";

if (!isTest) {
  bootstrap().catch((err: unknown) => {
    console.error("Failed to start server:", err);
    process.exit(1);
  });
}

export default bootstrap;
