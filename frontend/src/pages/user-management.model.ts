export function isUuid(value: string): boolean {
  return /^[0-9a-fA-F-]{36}$/.test(value);
}

export function validateAssignment(
  userId: string,
  roleId: string
): string | null {
  if (!isUuid(userId)) return "Invalid userId";
  if (!roleId) return "roleId is required";
  return null;
}

export function validateGrant(
  userId: string,
  permissionId: string
): string | null {
  if (!isUuid(userId)) return "Invalid userId";
  if (!permissionId) return "permissionId is required";
  return null;
}
