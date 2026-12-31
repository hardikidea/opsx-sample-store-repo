export interface UserRole {
  userId: string;
  roleId: string;
}

export interface UserRoleRepository {
  assign(userId: string, roleId: string): Promise<void>;
  unassign(userId: string, roleId: string): Promise<void>;
  findByUserId(userId: string): Promise<UserRole[]>;
  findByRoleId(roleId: string): Promise<UserRole[]>;
}
