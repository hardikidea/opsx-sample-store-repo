import { RoleRepository, Role } from "../repositories/role.repository.js";
import { UserRoleRepository } from "../repositories/user-role.repository.js";

export interface UserRoleServiceInterface {
  assignRole(userId: string, roleId: string): Promise<void>;
  revokeRole(userId: string, roleId: string): Promise<void>;
  getUserRoles(userId: string): Promise<Role[]>;
}

export class UserRoleService implements UserRoleServiceInterface {
  private readonly userRoleRepo: UserRoleRepository;
  private readonly roleRepo: RoleRepository;

  constructor(userRoleRepo: UserRoleRepository, roleRepo: RoleRepository) {
    this.userRoleRepo = userRoleRepo;
    this.roleRepo = roleRepo;
  }

  async assignRole(userId: string, roleId: string): Promise<void> {
    const role = await this.roleRepo.findById(roleId);
    if (!role) {
      throw new Error("role not found");
    }
    await this.userRoleRepo.assign(userId, roleId);
  }

  async revokeRole(userId: string, roleId: string): Promise<void> {
    await this.userRoleRepo.unassign(userId, roleId);
  }

  async getUserRoles(userId: string): Promise<Role[]> {
    const assignments = await this.userRoleRepo.findByUserId(userId);
    const roles: Role[] = [];
    for (const a of assignments) {
      const role = await this.roleRepo.findById(a.roleId);
      if (role) {
        roles.push(role);
      }
    }
    return roles;
  }
}
