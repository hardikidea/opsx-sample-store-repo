import { execSync } from "child_process";
import { resolve } from "node:path";

const backendDir = resolve(new URL(".", import.meta.url).pathname, "../backend");

// Apply pending migrations against the e2e test database, then seed default
// roles and permissions, before any e2e test runs. Mirrors CI
// (.github/workflows/test.yml), which runs migrate + seed via
// DatabaseBootstrap before backend tests.
export default async function globalSetup(): Promise<void> {
  execSync("npm run prisma:deploy", {
    cwd: backendDir,
    stdio: "inherit",
  });

  execSync(
    `npx tsx -e "(async () => { const { SeedRunner } = await import('./src/db/seed-runner.js'); await SeedRunner.create().seedDefaults(); })();"`,
    { cwd: backendDir, stdio: "inherit" },
  );
}
