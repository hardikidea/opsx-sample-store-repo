import { Permission, PermissionRepository } from "../repositories/permission.repository.js";

export interface PermissionServiceInterface {
  createPermission(
    key: string,
    resource: string,
    action: string,
    scope?: string,
    description?: string,
  ): Promise<Permission>;
  findPermissionById(id: string): Promise<Permission | null>;
  findPermissionByKey(key: string): Promise<Permission | null>;
  listPermissions(): Promise<Permission[]>;
  updatePermission(
    id: string,
    updates: { key?: string; resource?: string; action?: string; scope?: string; description?: string },
  ): Promise<Permission>;
  deletePermission(id: string): Promise<void>;
}

export class PermissionService implements PermissionServiceInterface {
  private readonly repo: PermissionRepository;

  constructor(repo: PermissionRepository) {
    this.repo = repo;
  }

  async createPermission(
    key: string,
    resource: string,
    action: string,
    scope?: string,
    description?: string,
  ): Promise<Permission> {
    const existing = await this.repo.findByKey(key);
    if (existing) {
      throw new Error("permission already exists");
    }
    return this.repo.create(key, resource, action, scope, description);
  }

  async findPermissionById(id: string): Promise<Permission | null> {
    return this.repo.findById(id);
  }

  async findPermissionByKey(key: string): Promise<Permission | null> {
    return this.repo.findByKey(key);
  }

  async listPermissions(): Promise<Permission[]> {
    return this.repo.list();
  }

  async updatePermission(
    id: string,
    updates: { key?: string; resource?: string; action?: string; scope?: string; description?: string },
  ): Promise<Permission> {
    const existing = await this.repo.findById(id);
    if (!existing) {
      throw new Error("permission not found");
    }
    if (updates.key && updates.key !== existing.key) {
      const duplicate = await this.repo.findByKey(updates.key);
      if (duplicate) {
        throw new Error("permission already exists");
      }
    }
    return this.repo.update(id, updates);
  }

  async deletePermission(id: string): Promise<void> {
    const existing = await this.repo.findById(id);
    if (!existing) {
      throw new Error("permission not found");
    }
    return this.repo.delete(id);
  }
}
