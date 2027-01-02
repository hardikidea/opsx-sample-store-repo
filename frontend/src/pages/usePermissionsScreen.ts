import { useCallback, useState } from "react";
import { type ApiClient, formatApiError } from "../api/client";
import { validatePermission } from "./permissions.model";

type Permission = {
  id: string;
  key: string;
  resource: string;
  action: string;
  scope?: string;
  description?: string;
};

export function usePermissionsScreen(client: ApiClient) {
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [key, setKey] = useState("");
  const [resource, setResource] = useState("");
  const [action, setAction] = useState("");
  const [scope, setScope] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");

  const loadPermissions = useCallback(() => {
    client
      .get<{ permissions: Permission[] }>("/rbac/permissions")
      .then((data) => setPermissions(data.permissions))
      .catch((err) =>
        setError(formatApiError(err, "Failed to load permissions").message)
      );
  }, [client]);

  const handleKeyChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setKey(event.currentTarget.value);
  };

  const handleResourceChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setResource(event.currentTarget.value);
  };

  const handleActionChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setAction(event.currentTarget.value);
  };

  const handleScopeChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setScope(event.currentTarget.value);
  };

  const handleDescriptionChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setDescription(event.currentTarget.value);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    const validationError = validatePermission(key, resource, action);
    if (validationError) {
      setError(validationError);
      return;
    }
    await client
      .post<Permission>("/rbac/permissions", {
        key,
        resource,
        action,
        scope,
        description,
      })
      .then(() => {
        setKey("");
        setResource("");
        setAction("");
        setScope("");
        setDescription("");
        loadPermissions();
      })
      .catch((err) =>
        setError(formatApiError(err, "Failed to create permission").message)
      );
  };

  return {
    permissions,
    key,
    resource,
    action,
    scope,
    description,
    error,
    loadPermissions,
    handleKeyChange,
    handleResourceChange,
    handleActionChange,
    handleScopeChange,
    handleDescriptionChange,
    handleSubmit,
  };
}
