import { UserPermission, UserPermissionRepository } from "../repositories/user-permission.repository.js";

export class InMemoryUserPermissionRepository implements UserPermissionRepository {
  private grants: Map<string, UserPermission> = new Map();
  private byUser: Map<string, string[]> = new Map();

  private key(userId: string, permissionId: string): string {
    return `${userId}:${permissionId}`;
  }

  async grant(userId: string, permissionId: string): Promise<void> {
    const k = this.key(userId, permissionId);
    if (this.grants.has(k)) {
      return;
    }
    const grant: UserPermission = { userId, permissionId };
    this.grants.set(k, grant);
    const ids = this.byUser.get(userId) ?? [];
    if (!ids.includes(permissionId)) {
      this.byUser.set(userId, [...ids, permissionId]);
    }
  }

  async revoke(userId: string, permissionId: string): Promise<void> {
    const k = this.key(userId, permissionId);
    this.grants.delete(k);
    const ids = this.byUser.get(userId) ?? [];
    this.byUser.set(userId, ids.filter((id) => id !== permissionId));
  }

  async findByUserId(userId: string): Promise<UserPermission[]> {
    const permissionIds = this.byUser.get(userId) ?? [];
    return permissionIds.map((permissionId) => ({ userId, permissionId }));
  }

  async findByPermissionId(permissionId: string): Promise<UserPermission[]> {
    const result: UserPermission[] = [];
    for (const grant of this.grants.values()) {
      if (grant.permissionId === permissionId) {
        result.push(grant);
      }
    }
    return result;
  }
}
