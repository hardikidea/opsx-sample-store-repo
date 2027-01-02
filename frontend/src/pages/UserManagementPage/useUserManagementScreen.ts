import { useState } from "react";
import { type ApiClient, formatApiError } from "../../shared/lib/client";
import { z } from "zod";
import { useForm } from "../../shared/hooks/useForm";
import { assignRoleSchema, grantPermissionSchema } from "../../shared/lib/schemas/user-management.schema";

type AssignRoleValues = z.infer<typeof assignRoleSchema>;
type GrantPermissionValues = z.infer<typeof grantPermissionSchema>;

export function useUserManagementScreen(client: ApiClient) {
  const [roles, setRoles] = useState<string[]>([]);
  const [permissions, setPermissions] = useState<string[]>([]);
  const [error, setError] = useState("");

  const assignForm = useForm({
    schema: assignRoleSchema,
    defaultValues: { userId: "", roleId: "" },
    onSubmit: async (values: AssignRoleValues) => {
      await client.post<{ roles: string[] }>(`/rbac/users/${values.userId}/roles`, {
        roleId: values.roleId,
      });
      const data = await client.get<{ roles: string[] }>(
        `/rbac/users/${values.userId}/roles`
      );
      setRoles(data.roles);
    },
  });

  const grantForm = useForm({
    schema: grantPermissionSchema,
    defaultValues: { userId: "", permissionId: "" },
    onSubmit: async (values: GrantPermissionValues) => {
      await client.post<{ permissions: string[] }>(
        `/rbac/users/${values.userId}/permissions`,
        { permissionId: values.permissionId }
      );
      const data = await client.get<{ permissions: string[] }>(
        `/rbac/users/${values.userId}/permissions`
      );
      setPermissions(data.permissions);
    },
  });

  const handleAssignRole = async (event: React.FormEvent) => {
    setError("");
    try {
      await assignForm.handleSubmit(event);
    } catch (err) {
      const { message } = formatApiError(err, "Failed to assign role.");
      setError(message);
    }
  };

  const handleGrantPermission = async (event: React.FormEvent) => {
    setError("");
    try {
      await grantForm.handleSubmit(event);
    } catch (err) {
      const { message } = formatApiError(err, "Failed to grant permission.");
      setError(message);
    }
  };

  return {
    roles,
    permissions,
    error,
    assignForm,
    grantForm,
    handleAssignRole,
    handleGrantPermission,
  };
}
