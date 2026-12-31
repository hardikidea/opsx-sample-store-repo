import { UserRole, UserRoleRepository } from "../repositories/user-role.repository.js";

export class InMemoryUserRoleRepository implements UserRoleRepository {
  private assignments: Map<string, UserRole> = new Map();
  private byUser: Map<string, string[]> = new Map();

  private key(userId: string, roleId: string): string {
    return `${userId}:${roleId}`;
  }

  async assign(userId: string, roleId: string): Promise<void> {
    const k = this.key(userId, roleId);
    if (this.assignments.has(k)) {
      return;
    }
    const assignment: UserRole = { userId, roleId };
    this.assignments.set(k, assignment);
    const ids = this.byUser.get(userId) ?? [];
    if (!ids.includes(roleId)) {
      this.byUser.set(userId, [...ids, roleId]);
    }
  }

  async unassign(userId: string, roleId: string): Promise<void> {
    const k = this.key(userId, roleId);
    this.assignments.delete(k);
    const ids = this.byUser.get(userId) ?? [];
    this.byUser.set(userId, ids.filter((id) => id !== roleId));
  }

  async findByUserId(userId: string): Promise<UserRole[]> {
    const roleIds = this.byUser.get(userId) ?? [];
    return roleIds.map((roleId) => ({ userId, roleId }));
  }

  async findByRoleId(roleId: string): Promise<UserRole[]> {
    const result: UserRole[] = [];
    for (const assignment of this.assignments.values()) {
      if (assignment.roleId === roleId) {
        result.push(assignment);
      }
    }
    return result;
  }
}
