import { execSync } from "child_process";
import { PrismaClient } from "@prisma/client";

export interface MigrationExecutor {
  deploy(): Promise<string[]>;
  rollback(): Promise<void>;
}

// Shells out to the Prisma CLI against the configured MySQL database.
export class PrismaCliExecutor implements MigrationExecutor {
  async deploy(): Promise<string[]> {
    const stdout = execSync("npx prisma migrate deploy", {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    }).toString();
    return parseAppliedMigrations(stdout);
  }

  async rollback(): Promise<void> {
    execSync("npx prisma migrate rollback", {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
  }
}

function parseAppliedMigrations(stdout: string): string[] {
  const applied: string[] = [];
  for (const line of stdout.split("\n")) {
    const match = line.match(/Applying migration `([^`]+)`/);
    const name = match?.[1];
    if (name !== undefined) {
      applied.push(name);
    }
  }
  return applied;
}

export interface SeedExecutor {
  upsertRole(name: string, description?: string): Promise<{ id: string; name: string }>;
  upsertPermission(
    key: string,
    resource: string,
    action: string,
    scope: string | null,
  ): Promise<{ id: string; key: string }>;
  findRolePermission(roleId: string, permissionId: string): Promise<boolean>;
  createRolePermission(roleId: string, permissionId: string): Promise<void>;
}

// Shells out to Prisma Client against the configured MySQL database.
export class PrismaSeedExecutor implements SeedExecutor {
  private readonly prisma: PrismaClient;

  constructor() {
    this.prisma = new PrismaClient();
  }

  async upsertRole(name: string, description?: string): Promise<{ id: string; name: string }> {
    const role = await this.prisma.role.upsert({
      where: { name },
      update: {},
      create: { name, description },
    });
    return { id: role.id, name: role.name };
  }

  async upsertPermission(
    key: string,
    resource: string,
    action: string,
    scope: string | null,
  ): Promise<{ id: string; key: string }> {
    const permission = await this.prisma.permission.upsert({
      where: { key },
      update: {},
      create: { key, resource, action, scope },
    });
    return { id: permission.id, key: permission.key };
  }

  async findRolePermission(roleId: string, permissionId: string): Promise<boolean> {
    const link = await this.prisma.rolePermission.findFirst({
      where: { roleId, permissionId },
    });
    return link !== null;
  }

  async createRolePermission(roleId: string, permissionId: string): Promise<void> {
    await this.prisma.rolePermission.create({
      data: {
        role: { connect: { id: roleId } },
        permission: { connect: { id: permissionId } },
      },
    });
  }
}
