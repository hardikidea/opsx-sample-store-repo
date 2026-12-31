export interface Permission {
  id: string;
  key: string;
  resource: string;
  action: string;
  scope?: string;
  description?: string;
}

export interface PermissionRepository {
  create(
    key: string,
    resource: string,
    action: string,
    scope?: string,
    description?: string,
  ): Promise<Permission>;
  findById(id: string): Promise<Permission | null>;
  findByKey(key: string): Promise<Permission | null>;
  list(): Promise<Permission[]>;
  update(
    id: string,
    updates: { key?: string; resource?: string; action?: string; scope?: string; description?: string },
  ): Promise<Permission>;
  delete(id: string): Promise<void>;
}
