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
  const [details, setDetails] = useState<{ path: string[]; message: string }[]>(
    []
  );

  const loadRoles = useCallback(() => {
    client
      .get<{ roles: Role[] }>("/rbac/roles")
      .then((data) => setRoles(data.roles))
      .catch((err) => {
        const { message, details: errDetails } = formatApiError(
          err,
          "Failed to load roles"
        );
        setError(message);
        setDetails(errDetails ?? []);
      });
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
    setDetails([]);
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
      .catch((err) => {
        const { message, details: errDetails } = formatApiError(
          err,
          "Failed to create role"
        );
        setError(message);
        setDetails(errDetails ?? []);
      });
  };

  return {
    roles,
    name,
    description,
    error,
    details,
    loadRoles,
    handleNameChange,
    handleDescriptionChange,
    handleSubmit,
  };
}
