export interface Role {
  id: string;
  name: string;
  description?: string;
}

export interface RoleRepository {
  create(name: string, description?: string): Promise<Role>;
  findById(id: string): Promise<Role | null>;
  findByName(name: string): Promise<Role | null>;
  list(): Promise<Role[]>;
  update(
    id: string,
    updates: { name?: string; description?: string },
  ): Promise<Role>;
  delete(id: string): Promise<void>;
}
