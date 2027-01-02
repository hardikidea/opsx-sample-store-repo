import { execSync } from "child_process";
import { resolve } from "node:path";
import { createConnection } from "node:net";

const repoRoot = resolve(new URL(".", import.meta.url).pathname, "../../");
const backendDir = resolve(repoRoot, "backend");
const MYSQL_PORT = 3306;
const BACKEND_PORT = 3000;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Runs a shell command, inheriting stdio so output streams to the CI log.
 */
function run(cmd: string, cwd: string, extraEnv: Record<string, string> = {}): void {
  execSync(cmd, {
    stdio: "inherit",
    cwd,
    env: { ...process.env, ...extraEnv },
  });
}

/**
 * Waits for MySQL to accept TCP connections on localhost:3306.
 */
async function waitForMysql(retries = 30, delayMs = 2000): Promise<void> {
  let lastErr: unknown;
  for (let i = 0; i < retries; i++) {
    try {
      await new Promise((resolve, reject) => {
        const socket = createConnection({ port: MYSQL_PORT, host: "127.0.0.1" });
        socket.once("connect", () => {
          socket.destroy();
          resolve(undefined);
        });
        socket.once("error", reject);
        setTimeout(() => reject(new Error("timeout")), 5000);
      });
      // eslint-disable-next-line no-console
      console.log("[global-setup] MySQL is ready");
      return;
    } catch (err) {
      lastErr = err;
      // eslint-disable-next-line no-console
      console.log(`[global-setup] MySQL not ready yet (attempt ${i + 1}/${retries})`);
      await sleep(delayMs);
    }
  }
  throw new Error(`MySQL did not become ready: ${lastErr}`);
}

/**
 * Waits for the backend /health endpoint to return 200.
 */
async function waitForBackend(retries = 30, delayMs = 2000): Promise<void> {
  let lastErr: unknown;
  for (let i = 0; i < retries; i++) {
    try {
      const res = await fetch(
        `http://127.0.0.1:${BACKEND_PORT}/health`,
        { signal: AbortSignal.timeout(10000) }
      );
      if (res.ok) {
        // eslint-disable-next-line no-console
        console.log("[global-setup] Backend is healthy");
        return;
      }
      throw new Error(`backend health returned ${res.status}`);
    } catch (err) {
      lastErr = err;
      // eslint-disable-next-line no-console
      console.log(`[global-setup] Backend not ready yet (attempt ${i + 1}/${retries})`);
      await sleep(delayMs);
    }
  }
  throw new Error(`Backend did not become healthy: ${lastErr}`);
}

export default async function globalSetup(): Promise<void> {
  // 1. Start datastores via Docker Compose (backend/frontend get secrets from
  //    the vault at startup in deploy environments).
  run("docker compose up -d mysql redis", repoRoot);

  // 2. Wait for MySQL to accept connections.
  await waitForMysql();

  // 3. Run Prisma migrations against the host-reachable MySQL (localhost:3306),
  //    then seed default roles and permissions.
  const dbUrl = "mysql://opsx:opspass@127.0.0.1:3306/opsx";
  run("npx prisma migrate deploy", backendDir, { DATABASE_URL: dbUrl });
  run(
    `npx tsx -e "(async () => { const { SeedRunner } = await import('./src/db/seed-runner.js'); await SeedRunner.create().seedDefaults(); })();"`,
    backendDir,
    { DATABASE_URL: dbUrl }
  );

  // 4. Seed the e2e users (admin / viewer / regular) with known passwords.
  run("npx tsx src/db/e2e-user-seed.ts", backendDir, { DATABASE_URL: dbUrl });

  // 5. Start backend + frontend (secrets injected by the vault at startup).
  run("docker compose up -d backend frontend", repoRoot);

  // 6. Health-check the backend before any e2e test runs.
  await waitForBackend();
}
