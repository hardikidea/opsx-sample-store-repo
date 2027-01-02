import { useEffect } from "react";
import { ApiClient } from "../../shared/lib/client";
import { useRolesScreen } from "./useRolesScreen";

type Props = {
  client: ApiClient;
};

export function RolesPage({ client }: Props) {
  const {
    roles,
    error,
    loadRoles,
    register,
    handleSubmit,
    formState,
  } = useRolesScreen(client);
  const { errors } = formState;

  useEffect(() => {
    loadRoles();
  }, [loadRoles]);

  return (
    <div>
      <h2 data-testid="roles-heading">Roles</h2>
      {error && <p data-testid="roles-error">{error}</p>}
      <ul data-testid="roles-list">
        {roles.map((role) => (
          <li key={role.id} data-testid="role-item">
            {role.name} - {role.description ?? ""}
          </li>
        ))}
      </ul>
      <form data-testid="create-role-form" onSubmit={handleSubmit}>
        <input
          data-testid="role-name-input"
          {...register("name")}
        />
        {errors.name && <p data-testid="role-name-error">{errors.name}</p>}
        <input
          data-testid="role-description-input"
          {...register("description")}
        />
        {errors.description && (
          <p data-testid="role-description-error">{errors.description}</p>
        )}
        <button type="submit" data-testid="create-role-button">
          Create role
        </button>
      </form>
    </div>
  );
}

export default RolesPage;
