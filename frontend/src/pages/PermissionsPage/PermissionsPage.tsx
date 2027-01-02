import { useEffect } from "react";
import { ApiClient } from "../../shared/lib/client";
import { usePermissionsScreen } from "./usePermissionsScreen";

type Props = {
  client: ApiClient;
};

export function PermissionsPage({ client }: Props) {
  const {
    permissions,
    error,
    loadPermissions,
    register,
    handleSubmit,
    formState,
  } = usePermissionsScreen(client);
  const { errors } = formState;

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
        <input
          data-testid="permission-key-input"
          {...register("key")}
        />
        {errors.key && <p data-testid="permission-key-error">{errors.key}</p>}
        <input
          data-testid="permission-resource-input"
          {...register("resource")}
        />
        {errors.resource && (
          <p data-testid="permission-resource-error">{errors.resource}</p>
        )}
        <input
          data-testid="permission-action-input"
          {...register("action")}
        />
        {errors.action && (
          <p data-testid="permission-action-error">{errors.action}</p>
        )}
        <input
          data-testid="permission-scope-input"
          {...register("scope")}
        />
        <input
          data-testid="permission-description-input"
          {...register("description")}
        />
        <button type="submit" data-testid="create-permission-button">
          Create permission
        </button>
        <span data-testid="create-status">{error}</span>
      </form>
    </div>
  );
}

export default PermissionsPage;
