export interface ParsedPermission {
  resource: string;
  action: string;
  scope?: string;
}

export function parsePermission(key: string): ParsedPermission {
  const parts = key.split(":");
  return {
    resource: parts[0] ?? "",
    action: parts[1] ?? "",
    ...(parts[2] !== undefined ? { scope: parts[2] } : {}),
  };
}

export function permissionMatches(required: string, userPermission: string): boolean {
  if (userPermission === required) {
    return true;
  }

  const req = parsePermission(required);
  const up = parsePermission(userPermission);

  // Super wildcard *:* matches anything
  if (up.resource === "*" && up.action === "*") {
    return true;
  }

  // Resource wildcard resource:* matches any action on that resource
  if (up.action === "*" && up.resource === req.resource) {
    return true;
  }

  // Exact resource:action match (scope on the user permission is satisfied);
  // when the required permission names a scope, the user must hold that scope.
  if (up.resource === req.resource && up.action === req.action) {
    if (req.scope !== undefined) {
      return up.scope === req.scope;
    }
    return true;
  }

  return false;
}

export function hasPermission(required: string, permissions: string[]): boolean {
  return permissions.some((p) => permissionMatches(required, p));
}

export function hasAllPermissions(required: string[], permissions: string[]): boolean {
  return required.every((r) => hasPermission(r, permissions));
}

export function hasAnyPermission(required: string[], permissions: string[]): boolean {
  return required.some((r) => hasPermission(r, permissions));
}

export function hasRole(role: string, roles: string[]): boolean {
  return roles.includes(role);
}

export function hasAnyRole(roles: string[], userRoles: string[]): boolean {
  return roles.some((r) => userRoles.includes(r));
}

export function hasAllRoles(required: string[], userRoles: string[]): boolean {
  return required.every((r) => userRoles.includes(r));
}
