import { ApiClient } from "../api/client";
import { useUserManagementScreen } from "./useUserManagementScreen";

type Props = {
  client: ApiClient;
};

export function UserManagementPage({ client }: Props) {
  const {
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
  } = useUserManagementScreen(client);

  return (
    <div>
      <h2 data-testid="user-management-heading">User management</h2>
      {error && <p data-testid="user-management-error">{error}</p>}
      <form data-testid="assign-role-form" onSubmit={handleAssignRole}>
        <input data-testid="user-id-input" value={userId} onChange={handleUserIdChange} />
        <input data-testid="role-id-input" value={roleId} onChange={handleRoleIdChange} />
        <button type="submit" data-testid="assign-role-button">
          Assign role
        </button>
      </form>
      <form data-testid="grant-permission-form" onSubmit={handleGrantPermission}>
        <input data-testid="grant-user-id-input" value={userId} onChange={handleUserIdChange} />
        <input data-testid="permission-id-input" value={permissionId} onChange={handlePermissionIdChange} />
        <button type="submit" data-testid="grant-permission-button">
          Grant permission
        </button>
      </form>
      <p data-testid="user-roles">{roles.join(", ")}</p>
      <p data-testid="user-permissions">{permissions.join(", ")}</p>
    </div>
  );
}

export default UserManagementPage;
