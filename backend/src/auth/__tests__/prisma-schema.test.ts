import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { execSync } from "child_process";
import { readFileSync } from "fs";
import { join } from "path";

describe("prisma schema (RBAC data model)", () => {
  const schemaPath = join(__dirname, "../../../prisma/schema.prisma");

  beforeEach(() => {
    vi.stubEnv("DATABASE_URL", "mysql://opsx:opsxpass@mysql:3306/opsx");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("exists and defines RBAC models", () => {
    expect(() => readFileSync(schemaPath, "utf8")).not.toThrow();
    const schema = readFileSync(schemaPath, "utf8");
    for (const model of [
      "Role",
      "Permission",
      "RolePermission",
      "UserRole",
      "UserPermission",
    ]) {
      expect(schema).toContain(`model ${model}`);
    }
  });

  it("passes prisma validate", () => {
    expect(() =>
      execSync(`npx prisma validate --schema ${schemaPath}`, {
        stdio: "pipe",
      })
    ).not.toThrow();
  });
});
