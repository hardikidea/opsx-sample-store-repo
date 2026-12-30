import { readFileSync } from "node:fs";
import { existsSync } from "node:fs";
import { resolve } from "node:path";

/**
 * Loads variables from env files without overriding variables already set in
 * the shell. Load order (later files win):
 *   1. .env
 *   2. .env.{NODE_ENV}        (e.g. .env.development / .env.production)
 *   3. .env.{NODE_ENV}.local  (local overrides, never committed)
 *
 * Same convention used by backend/ and frontend/ — configuration lives in env,
 * not in code.
 */
export function loadEnv(): void {
  const envFiles = [".env"];
  const nodeEnv = process.env.NODE_ENV || "development";
  envFiles.push(`.env.${nodeEnv}`, `.env.${nodeEnv}.local`);

  for (const fileName of envFiles) {
    const envPath = resolve(process.cwd(), fileName);
    if (!existsSync(envPath)) {
      continue;
    }

    for (const rawLine of readFileSync(envPath, "utf8").split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith("#")) {
        continue;
      }

      const eq = line.indexOf("=");
      if (eq === -1) {
        continue;
      }

      const key = line.slice(0, eq).trim();
      const value = line.slice(eq + 1).trim();

      if (key && process.env[key] === undefined) {
        process.env[key] = value;
      }
    }
  }
}

export function getEnv(key: string, fallback?: string): string {
  const value = process.env[key];
  if (value !== undefined && value !== "") {
    return value;
  }
  if (fallback !== undefined) {
    return fallback;
  }
  throw new Error(`Missing required env var: ${key}`);
}

export const E2E_ENV = {
  NODE_ENV: getEnv("NODE_ENV", "development"),
  BASE_URL: getEnv("BASE_URL", "http://localhost:5173"),
  BACKEND_URL: getEnv("BACKEND_URL", "http://localhost:3000"),
  HEADLESS: process.env.HEADLESS !== "false",
};
