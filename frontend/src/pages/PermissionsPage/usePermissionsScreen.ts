import { useCallback, useState } from "react";
import { type ApiClient, formatApiError } from "../../shared/lib/client";
import { z } from "zod";
import { useForm } from "../../shared/hooks/useForm";
import { permissionsSchema } from "../../shared/lib/schemas/permissions.schema";

type Permission = {
  id: string;
  key: string;
  resource: string;
  action: string;
  scope?: string;
  description?: string;
};

type PermissionValues = z.infer<typeof permissionsSchema>;

export function usePermissionsScreen(client: ApiClient) {
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [error, setError] = useState("");
  const form = useForm({
    schema: permissionsSchema,
    defaultValues: {
      key: "",
      resource: "",
      action: "",
      scope: "",
      description: "",
    },
    onSubmit: async (values: PermissionValues) => {
      await client.post<Permission>("/rbac/permissions", {
        key: values.key,
        resource: values.resource,
        action: values.action,
        scope: values.scope,
        description: values.description,
      });
    },
  });

  const loadPermissions = useCallback(() => {
    client
      .get<{ permissions: Permission[] }>("/rbac/permissions")
      .then((data) => setPermissions(data.permissions))
      .catch((err) => {
        const { message } = formatApiError(err, "Failed to load permissions");
        setError(message);
      });
  }, [client]);

  const handleSubmit = async (event: React.FormEvent) => {
    setError("");
    try {
      const submitted = await form.handleSubmit(event);
      if (!submitted) {
        return;
      }
      form.reset();
      loadPermissions();
    } catch (err) {
      const { message, details: errDetails } = formatApiError(
        err,
        "Failed to create permission."
      );
      setError(message);
      if (errDetails) {
        for (const detail of errDetails) {
          const field = detail.path[0];
          if (field !== undefined) {
            form.setFieldError(field as keyof PermissionValues, detail.message);
          }
        }
      }
    }
  };

  return {
    permissions,
    error,
    loadPermissions,
    ...form,
    handleSubmit,
  };
}
