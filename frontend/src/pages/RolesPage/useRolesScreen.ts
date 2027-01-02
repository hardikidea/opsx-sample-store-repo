import { useCallback, useState } from "react";
import { type ApiClient, formatApiError } from "../../shared/lib/client";
import { z } from "zod";
import { useForm } from "../../shared/hooks/useForm";
import { rolesSchema } from "../../shared/lib/schemas/roles.schema";

type Role = {
  id: string;
  name: string;
  description?: string;
};

type RoleValues = z.infer<typeof rolesSchema>;

export function useRolesScreen(client: ApiClient) {
  const [roles, setRoles] = useState<Role[]>([]);
  const [error, setError] = useState("");
  const form = useForm({
    schema: rolesSchema,
    defaultValues: { name: "", description: "" },
    onSubmit: async (values: RoleValues) => {
      await client.post<Role>("/rbac/roles", {
        name: values.name,
        description: values.description,
      });
    },
  });

  const loadRoles = useCallback(() => {
    client
      .get<{ roles: Role[] }>("/rbac/roles")
      .then((data) => setRoles(data.roles))
      .catch((err) => {
        const { message } = formatApiError(err, "Failed to load roles");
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
      loadRoles();
    } catch (err) {
      const { message, details: errDetails } = formatApiError(
        err,
        "Failed to create role."
      );
      setError(message);
      if (errDetails) {
        for (const detail of errDetails) {
          const field = detail.path[0];
          if (field !== undefined) {
            form.setFieldError(field as keyof RoleValues, detail.message);
          }
        }
      }
    }
  };

  return {
    roles,
    error,
    loadRoles,
    ...form,
    handleSubmit,
  };
}
