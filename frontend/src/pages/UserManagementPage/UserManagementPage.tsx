import { ApiClient } from "../../shared/lib/client";
import { useUserManagementScreen } from "./useUserManagementScreen";

type Props = {
  client: ApiClient;
};

export function UserManagementPage({ client }: Props) {
  const { assignForm, grantForm, handleAssignRole, handleGrantPermission, roles, permissions, error } =
    useUserManagementScreen(client);
  const assignErrors = assignForm.formState.errors;
  const grantErrors = grantForm.formState.errors;

  return (
    <div>
      <h2 data-testid="user-management-heading">User management</h2>
      {error && <p data-testid="user-management-error">{error}</p>}
      <form data-testid="assign-role-form" onSubmit={handleAssignRole}>
        <input
          data-testid="user-id-input"
          {...assignForm.register("userId")}
        />
        {assignErrors.userId && <p data-testid="user-id-error">{assignErrors.userId}</p>}
        <input
          data-testid="role-id-input"
          {...assignForm.register("roleId")}
        />
        {assignErrors.roleId && <p data-testid="role-id-error">{assignErrors.roleId}</p>}
        <button type="submit" data-testid="assign-role-button">
          Assign role
        </button>
      </form>
      <form data-testid="grant-permission-form" onSubmit={handleGrantPermission}>
        <input
          data-testid="grant-user-id-input"
          {...grantForm.register("userId")}
        />
        {grantErrors.userId && (
          <p data-testid="grant-user-id-error">{grantErrors.userId}</p>
        )}
        <input
          data-testid="permission-id-input"
          {...grantForm.register("permissionId")}
        />
        {grantErrors.permissionId && (
          <p data-testid="permission-id-error">{grantErrors.permissionId}</p>
        )}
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
