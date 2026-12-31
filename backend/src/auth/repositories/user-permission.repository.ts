export interface UserPermission {
  userId: string;
  permissionId: string;
}

export interface UserPermissionRepository {
  grant(userId: string, permissionId: string): Promise<void>;
  revoke(userId: string, permissionId: string): Promise<void>;
  findByUserId(userId: string): Promise<UserPermission[]>;
  findByPermissionId(permissionId: string): Promise<UserPermission[]>;
}
