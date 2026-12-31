import { Role, RoleRepository } from "../repositories/role.repository.js";
import { randomUUID } from "crypto";

export class InMemoryRoleRepository implements RoleRepository {
  private roles: Map<string, Role> = new Map();
  private byName: Map<string, string> = new Map();

  async create(name: string, description?: string): Promise<Role> {
    if (this.byName.has(name)) {
      throw new Error("role already exists");
    }
    const id = randomUUID();
    const role: Role = { id, name, ...(description ? { description } : {}) };
    this.roles.set(id, role);
    this.byName.set(name, id);
    return role;
  }

  async findById(id: string): Promise<Role | null> {
    return this.roles.get(id) ?? null;
  }

  async findByName(name: string): Promise<Role | null> {
    const id = this.byName.get(name);
    if (!id) {
      return null;
    }
    return this.roles.get(id) ?? null;
  }

  async list(): Promise<Role[]> {
    return Array.from(this.roles.values());
  }

  async update(
    id: string,
    updates: { name?: string; description?: string },
  ): Promise<Role> {
    const role = this.roles.get(id);
    if (!role) {
      throw new Error("role not found");
    }
    if (updates.name && updates.name !== role.name) {
      if (this.byName.has(updates.name)) {
        throw new Error("role already exists");
      }
      this.byName.delete(role.name);
      this.byName.set(updates.name, id);
    }
    const updated: Role = { ...role };
    if (updates.name !== undefined) updated.name = updates.name;
    if (updates.description !== undefined) {
      updated.description = updates.description;
    }
    this.roles.set(id, updated);
    return updated;
  }

  async delete(id: string): Promise<void> {
    const role = this.roles.get(id);
    if (!role) {
      throw new Error("role not found");
    }
    this.byName.delete(role.name);
    this.roles.delete(id);
  }
}
