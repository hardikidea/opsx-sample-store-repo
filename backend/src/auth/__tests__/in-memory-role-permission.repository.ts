import { RolePermission, RolePermissionRepository } from "../repositories/role-permission.repository.js";

export class InMemoryRolePermissionRepository implements RolePermissionRepository {
  private assignments: Map<string, RolePermission> = new Map();
  private byRole: Map<string, string[]> = new Map();

  private key(roleId: string, permissionId: string): string {
    return `${roleId}:${permissionId}`;
  }

  async assign(roleId: string, permissionId: string): Promise<void> {
    const k = this.key(roleId, permissionId);
    if (this.assignments.has(k)) {
      return;
    }
    const assignment: RolePermission = { roleId, permissionId };
    this.assignments.set(k, assignment);
    const ids = this.byRole.get(roleId) ?? [];
    if (!ids.includes(permissionId)) {
      this.byRole.set(roleId, [...ids, permissionId]);
    }
  }

  async unassign(roleId: string, permissionId: string): Promise<void> {
    const k = this.key(roleId, permissionId);
    this.assignments.delete(k);
    const ids = this.byRole.get(roleId) ?? [];
    this.byRole.set(roleId, ids.filter((id) => id !== permissionId));
  }

  async findByRoleId(roleId: string): Promise<RolePermission[]> {
    const permissionIds = this.byRole.get(roleId) ?? [];
    return permissionIds.map((permissionId) => ({ roleId, permissionId }));
  }

  async findByPermissionId(permissionId: string): Promise<RolePermission[]> {
    const result: RolePermission[] = [];
    for (const assignment of this.assignments.values()) {
      if (assignment.permissionId === permissionId) {
        result.push(assignment);
      }
    }
    return result;
  }
}
