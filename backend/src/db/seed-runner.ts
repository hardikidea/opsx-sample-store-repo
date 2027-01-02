import { PrismaClient } from "@prisma/client";

export interface SeedResult {
  roles: string[];
  permissions: string[];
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
class PrismaSeedExecutor implements SeedExecutor {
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

export class SeedRunner {
  private readonly executor: SeedExecutor;

  static create(): SeedRunner {
    return new SeedRunner(new PrismaSeedExecutor());
  }

  static createNull(executor: SeedExecutor): SeedRunner {
    return new SeedRunner(executor);
  }

  private constructor(executor: SeedExecutor) {
    this.executor = executor;
  }

  async seedDefaults(): Promise<SeedResult> {
    const admin = await this.executor.upsertRole("admin", "Full administrative access");
    const user = await this.executor.upsertRole("user", "Default authenticated user");
    const viewer = await this.executor.upsertRole("viewer", "Read-only access");

    const allAccess = await this.executor.upsertPermission("*:*", "*", "*", null);
    const profileRead = await this.executor.upsertPermission(
      "profile:read",
      "profile",
      "read",
      null,
    );
    const profileWrite = await this.executor.upsertPermission(
      "profile:write",
      "profile",
      "write",
      null,
    );

    await this.grant(admin.id, allAccess.id);
    await this.grant(user.id, profileRead.id);
    await this.grant(user.id, profileWrite.id);
    await this.grant(viewer.id, profileRead.id);

    return {
      roles: [admin.name, user.name, viewer.name],
      permissions: [allAccess.key, profileRead.key, profileWrite.key],
    };
  }

  private async grant(roleId: string, permissionId: string): Promise<void> {
    if (await this.executor.findRolePermission(roleId, permissionId)) {
      return;
    }
    await this.executor.createRolePermission(roleId, permissionId);
  }
}

interface SeedRole {
  id: string;
  name: string;
  description?: string;
}

interface SeedPermission {
  id: string;
  key: string;
  resource: string;
  action: string;
  scope: string | null;
}

// Embedded stub for offline/test use. Lives in production code, not test files.
// createRolePermission throws when the link already exists, mirroring the
// unique constraint on RolePermission(roleId, permissionId).
export class StubbedSeedExecutor implements SeedExecutor {
  readonly roles: Map<string, SeedRole> = new Map();
  readonly permissions: Map<string, SeedPermission> = new Map();
  readonly rolePermissions: Set<string> = new Set();

  async upsertRole(name: string, description?: string): Promise<SeedRole> {
    const existing = this.roles.get(name);
    if (existing) {
      return existing;
    }
    const role: SeedRole = { id: crypto.randomUUID(), name, ...(description ? { description } : {}) };
    this.roles.set(name, role);
    return role;
  }

  async upsertPermission(
    key: string,
    resource: string,
    action: string,
    scope: string | null,
  ): Promise<SeedPermission> {
    const existing = this.permissions.get(key);
    if (existing) {
      return existing;
    }
    const permission: SeedPermission = {
      id: crypto.randomUUID(),
      key,
      resource,
      action,
      scope,
    };
    this.permissions.set(key, permission);
    return permission;
  }

  async findRolePermission(roleId: string, permissionId: string): Promise<boolean> {
    return this.rolePermissions.has(`${roleId}::${permissionId}`);
  }

  async createRolePermission(roleId: string, permissionId: string): Promise<void> {
    const link = `${roleId}::${permissionId}`;
    if (this.rolePermissions.has(link)) {
      throw new Error("role permission already exists");
    }
    this.rolePermissions.add(link);
  }
}
