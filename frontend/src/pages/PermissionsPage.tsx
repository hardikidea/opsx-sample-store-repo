import { useEffect } from "react";
import { ApiClient } from "../api/client";
import { usePermissionsScreen } from "./usePermissionsScreen";

type Props = {
  client: ApiClient;
};

export function PermissionsPage({ client }: Props) {
  const {
    permissions,
    error,
    loadPermissions,
    handleKeyChange,
    handleResourceChange,
    handleActionChange,
    handleScopeChange,
    handleDescriptionChange,
    handleSubmit,
  } = usePermissionsScreen(client);

  useEffect(() => {
    loadPermissions();
  }, [loadPermissions]);

  return (
    <div>
      <h2 data-testid="permissions-heading">Permissions</h2>
      {error && <p data-testid="permissions-error">{error}</p>}
      <ul data-testid="permissions-list">
        {permissions.map((permission) => (
          <li key={permission.id} data-testid="permission-item">
            {permission.key}
          </li>
        ))}
      </ul>
      <form data-testid="create-permission-form" onSubmit={handleSubmit}>
        <input data-testid="permission-key-input" onChange={handleKeyChange} />
        <input data-testid="permission-resource-input" onChange={handleResourceChange} />
        <input data-testid="permission-action-input" onChange={handleActionChange} />
        <input data-testid="permission-scope-input" onChange={handleScopeChange} />
        <input data-testid="permission-description-input" onChange={handleDescriptionChange} />
        <button type="submit" data-testid="create-permission-button">
          Create permission
        </button>
        <span data-testid="create-status">{error}</span>
      </form>
    </div>
  );
}

export default PermissionsPage;
