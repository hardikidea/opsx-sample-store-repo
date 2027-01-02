import { createServer } from "./app.js";
import { Application } from "express";
import { DatabaseBootstrap } from "./db/database-bootstrap.js";
import { HttpsGuard } from "./https-guard.js";
import { SecretsManagerClient } from "@aws-sdk/client-secrets-manager";
import { SecretProvider } from "./secrets/secret-provider.js";
import { StartupLoader } from "./secrets/startup-loader.js";
import { Logger } from "./infrastructure/logger.js";
import { RedisClient, RedisAdapter } from "./infrastructure/redis.js";
import { createClient } from "redis";

export function createLogMessage(port: number): string {
  return `backend listening on http://localhost:${port}`;
}

/**
 * Creates the Redis client used by the backend. When REDIS_URL is set a real
 * redis client is created and wrapped; otherwise the in-memory null stub is
 * used so the app starts and serves traffic without Redis (fail-open).
 */
export function createRedisClient(url: string | undefined = process.env.REDIS_URL): RedisClient {
  if (!url) {
    return RedisClient.createNull();
  }
  return RedisClient.create(new RedisAdapter(createClient({ url })));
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

  const redis = createRedisClient();
  const server = createServer(undefined, redis);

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
