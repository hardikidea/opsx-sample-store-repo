import { useState } from "react";
import { type ApiClient, formatApiError } from "../api/client";
import { validateAssignment, validateGrant } from "./user-management.model";

export function useUserManagementScreen(client: ApiClient) {
  const [userId, setUserId] = useState("");
  const [roleId, setRoleId] = useState("");
  const [permissionId, setPermissionId] = useState("");
  const [roles, setRoles] = useState<string[]>([]);
  const [permissions, setPermissions] = useState<string[]>([]);
  const [error, setError] = useState("");

  const handleUserIdChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setUserId(event.currentTarget.value);
  };

  const handleRoleIdChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setRoleId(event.currentTarget.value);
  };

  const handlePermissionIdChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setPermissionId(event.currentTarget.value);
  };

  const handleAssignRole = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    const validationError = validateAssignment(userId, roleId);
    if (validationError) {
      setError(validationError);
      return;
    }
    await client
      .post<{ roles: string[] }>(`/rbac/users/${userId}/roles`, { roleId })
      .then(() =>
        client
          .get<{ roles: string[] }>(`/rbac/users/${userId}/roles`)
          .then((data) => setRoles(data.roles))
          .catch((err) =>
            setError(formatApiError(err, "Failed to load user roles").message)
          )
      )
      .catch((err) => setError(formatApiError(err, "Failed to assign role").message));
  };

  const handleGrantPermission = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    const validationError = validateGrant(userId, permissionId);
    if (validationError) {
      setError(validationError);
      return;
    }
    await client
      .post<{ permissions: string[] }>(
        `/rbac/users/${userId}/permissions`,
        { permissionId }
      )
      .then(() =>
        client
          .get<{ permissions: string[] }>(
            `/rbac/users/${userId}/permissions`
          )
          .then((data) => setPermissions(data.permissions))
          .catch((err) =>
            setError(formatApiError(err, "Failed to load user permissions").message)
          )
      )
      .catch((err) =>
        setError(formatApiError(err, "Failed to grant permission").message)
      );
  };

  return {
    userId,
    roleId,
    permissionId,
    roles,
    permissions,
    error,
    handleUserIdChange,
    handleRoleIdChange,
    handlePermissionIdChange,
    handleAssignRole,
    handleGrantPermission,
  };
}
