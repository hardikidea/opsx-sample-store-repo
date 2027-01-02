import { useCallback, useState } from "react";
import { type ApiClient, formatApiError } from "../api/client";
import { validateRole } from "./roles.model";

type Role = {
  id: string;
  name: string;
  description?: string;
};

export function useRolesScreen(client: ApiClient) {
  const [roles, setRoles] = useState<Role[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");

  const loadRoles = useCallback(() => {
    client
      .get<{ roles: Role[] }>("/rbac/roles")
      .then((data) => setRoles(data.roles))
      .catch((err) => setError(formatApiError(err, "Failed to load roles").message));
  }, [client]);

  const handleNameChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setName(event.currentTarget.value);
  };

  const handleDescriptionChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setDescription(event.currentTarget.value);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    const validationError = validateRole(name);
    if (validationError) {
      setError(validationError);
      return;
    }
    await client
      .post<Role>("/rbac/roles", { name, description })
      .then(() => {
        setName("");
        setDescription("");
        loadRoles();
      })
      .catch((err) => setError(formatApiError(err, "Failed to create role").message));
  };

  return {
    roles,
    name,
    description,
    error,
    loadRoles,
    handleNameChange,
    handleDescriptionChange,
    handleSubmit,
  };
}
