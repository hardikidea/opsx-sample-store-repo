import { Permission, PermissionRepository } from "../repositories/permission.repository.js";
import { randomUUID } from "crypto";

export class InMemoryPermissionRepository implements PermissionRepository {
  private permissions: Map<string, Permission> = new Map();
  private byKey: Map<string, string> = new Map();

  async create(
    key: string,
    resource: string,
    action: string,
    scope?: string,
    description?: string,
  ): Promise<Permission> {
    if (this.byKey.has(key)) {
      throw new Error("permission already exists");
    }
    const id = randomUUID();
    const perm: Permission = {
      id,
      key,
      resource,
      action,
      ...(scope ? { scope } : {}),
      ...(description ? { description } : {}),
    };
    this.permissions.set(id, perm);
    this.byKey.set(key, id);
    return perm;
  }

  async findById(id: string): Promise<Permission | null> {
    return this.permissions.get(id) ?? null;
  }

  async findByKey(key: string): Promise<Permission | null> {
    const id = this.byKey.get(key);
    if (!id) {
      return null;
    }
    return this.permissions.get(id) ?? null;
  }

  async list(): Promise<Permission[]> {
    return Array.from(this.permissions.values());
  }

  async update(
    id: string,
    updates: { key?: string; resource?: string; action?: string; scope?: string; description?: string },
  ): Promise<Permission> {
    const perm = this.permissions.get(id);
    if (!perm) {
      throw new Error("permission not found");
    }
    if (updates.key && updates.key !== perm.key) {
      if (this.byKey.has(updates.key)) {
        throw new Error("permission already exists");
      }
      this.byKey.delete(perm.key);
      this.byKey.set(updates.key, id);
    }
    const updated: Permission = { ...perm };
    if (updates.key !== undefined) updated.key = updates.key;
    if (updates.resource !== undefined) updated.resource = updates.resource;
    if (updates.action !== undefined) updated.action = updates.action;
    if (updates.scope !== undefined) updated.scope = updates.scope;
    if (updates.description !== undefined) {
      updated.description = updates.description;
    }
    this.permissions.set(id, updated);
    return updated;
  }

  async delete(id: string): Promise<void> {
    const perm = this.permissions.get(id);
    if (!perm) {
      throw new Error("permission not found");
    }
    this.byKey.delete(perm.key);
    this.permissions.delete(id);
  }
}
