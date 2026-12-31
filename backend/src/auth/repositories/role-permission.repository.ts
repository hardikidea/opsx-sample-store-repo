export interface RolePermission {
  roleId: string;
  permissionId: string;
}

export interface RolePermissionRepository {
  assign(roleId: string, permissionId: string): Promise<void>;
  unassign(roleId: string, permissionId: string): Promise<void>;
  findByRoleId(roleId: string): Promise<RolePermission[]>;
  findByPermissionId(permissionId: string): Promise<RolePermission[]>;
}
