import { execSync } from "child_process";
import { resolve } from "node:path";

export default async function globalSetup(): Promise<void> {
  // Apply pending migrations against the e2e test database before any e2e
  // test runs. The backend seeds default roles and permissions on startup
  // (DatabaseBootstrap: migrate -> seed -> listen), so e2e tests run against
  // a migrated and seeded API.
  execSync("npm run prisma:deploy", {
    cwd: resolve(new URL(".", import.meta.url).pathname, "../backend"),
    stdio: "inherit",
  });
}
