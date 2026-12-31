import { Role, RoleRepository } from "../repositories/role.repository.js";

export interface RoleServiceInterface {
  createRole(name: string, description?: string): Promise<Role>;
  findRoleById(id: string): Promise<Role | null>;
  findRoleByName(name: string): Promise<Role | null>;
  listRoles(): Promise<Role[]>;
  updateRole(
    id: string,
    updates: { name?: string; description?: string },
  ): Promise<Role>;
  deleteRole(id: string): Promise<void>;
}

export class RoleService implements RoleServiceInterface {
  private readonly repo: RoleRepository;

  constructor(repo: RoleRepository) {
    this.repo = repo;
  }

  async createRole(name: string, description?: string): Promise<Role> {
    const existing = await this.repo.findByName(name);
    if (existing) {
      throw new Error("role already exists");
    }
    return this.repo.create(name, description);
  }

  async findRoleById(id: string): Promise<Role | null> {
    return this.repo.findById(id);
  }

  async findRoleByName(name: string): Promise<Role | null> {
    return this.repo.findByName(name);
  }

  async listRoles(): Promise<Role[]> {
    return this.repo.list();
  }

  async updateRole(
    id: string,
    updates: { name?: string; description?: string },
  ): Promise<Role> {
    const existing = await this.repo.findById(id);
    if (!existing) {
      throw new Error("role not found");
    }
    if (updates.name && updates.name !== existing.name) {
      const duplicate = await this.repo.findByName(updates.name);
      if (duplicate) {
        throw new Error("role already exists");
      }
    }
    return this.repo.update(id, updates);
  }

  async deleteRole(id: string): Promise<void> {
    const existing = await this.repo.findById(id);
    if (!existing) {
      throw new Error("role not found");
    }
    return this.repo.delete(id);
  }
}
