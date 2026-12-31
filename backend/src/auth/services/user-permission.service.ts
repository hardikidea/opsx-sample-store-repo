import { PermissionRepository, Permission } from "../repositories/permission.repository.js";
import { UserPermissionRepository } from "../repositories/user-permission.repository.js";

export interface UserPermissionServiceInterface {
  grantPermission(userId: string, permissionId: string): Promise<void>;
  revokePermission(userId: string, permissionId: string): Promise<void>;
  getUserPermissions(userId: string): Promise<Permission[]>;
}

export class UserPermissionService implements UserPermissionServiceInterface {
  private readonly userPermRepo: UserPermissionRepository;
  private readonly permRepo: PermissionRepository;

  constructor(
    userPermRepo: UserPermissionRepository,
    permRepo: PermissionRepository,
  ) {
    this.userPermRepo = userPermRepo;
    this.permRepo = permRepo;
  }

  async grantPermission(userId: string, permissionId: string): Promise<void> {
    const permission = await this.permRepo.findById(permissionId);
    if (!permission) {
      throw new Error("permission not found");
    }
    await this.userPermRepo.grant(userId, permissionId);
  }

  async revokePermission(userId: string, permissionId: string): Promise<void> {
    await this.userPermRepo.revoke(userId, permissionId);
  }

  async getUserPermissions(userId: string): Promise<Permission[]> {
    const grants = await this.userPermRepo.findByUserId(userId);
    const permissions: Permission[] = [];
    for (const g of grants) {
      const permission = await this.permRepo.findById(g.permissionId);
      if (permission) {
        permissions.push(permission);
      }
    }
    return permissions;
  }
}
