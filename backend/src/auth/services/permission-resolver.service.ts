import { RoleRepository } from "../repositories/role.repository.js";
import { PermissionRepository } from "../repositories/permission.repository.js";
import { UserRoleRepository } from "../repositories/user-role.repository.js";
import { RolePermissionRepository } from "../repositories/role-permission.repository.js";
import { UserPermissionRepository } from "../repositories/user-permission.repository.js";

export interface ResolvedAuthorization {
  roles: string[];
  permissions: string[];
}

export interface PermissionResolverServiceInterface {
  resolveForUser(userId: string): Promise<ResolvedAuthorization>;
}

export class PermissionResolverService implements PermissionResolverServiceInterface {
  private readonly roleRepo: RoleRepository;
  private readonly permRepo: PermissionRepository;
  private readonly userRoleRepo: UserRoleRepository;
  private readonly rolePermRepo: RolePermissionRepository;
  private readonly userPermRepo: UserPermissionRepository;

  constructor(
    roleRepo: RoleRepository,
    permRepo: PermissionRepository,
    userRoleRepo: UserRoleRepository,
    rolePermRepo: RolePermissionRepository,
    userPermRepo: UserPermissionRepository,
  ) {
    this.roleRepo = roleRepo;
    this.permRepo = permRepo;
    this.userRoleRepo = userRoleRepo;
    this.rolePermRepo = rolePermRepo;
    this.userPermRepo = userPermRepo;
  }

  async resolveForUser(userId: string): Promise<ResolvedAuthorization> {
    const userRoles = await this.userRoleRepo.findByUserId(userId);
    const roles: string[] = [];
    const permissions = new Set<string>();

    for (const userRole of userRoles) {
      const role = await this.roleRepo.findById(userRole.roleId);
      if (role) {
        roles.push(role.name);
        const rolePermissions = await this.rolePermRepo.findByRoleId(role.id);
        for (const rp of rolePermissions) {
          const permission = await this.permRepo.findById(rp.permissionId);
          if (permission) {
            permissions.add(permission.key);
          }
        }
      }
    }

    const userPermissions = await this.userPermRepo.findByUserId(userId);
    for (const up of userPermissions) {
      const permission = await this.permRepo.findById(up.permissionId);
      if (permission) {
        permissions.add(permission.key);
      }
    }

    return {
      roles,
      permissions: Array.from(permissions),
    };
  }
}
