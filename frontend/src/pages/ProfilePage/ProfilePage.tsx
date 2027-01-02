import { useEffect } from "react";
import { ApiClient } from "../../shared/lib/client";
import { useProfileScreen } from "./useProfileScreen";

type Props = {
  client: ApiClient;
};

export function ProfilePage({ client }: Props) {
  const { user, error, loadUser, formatList } = useProfileScreen(client);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  if (error) {
    return <p data-testid="profile-error">{error}</p>;
  }
  if (!user) {
    return <p data-testid="profile-loading">Loading...</p>;
  }

  return (
    <div data-testid="profile">
      <p data-testid="profile-id">{user.id}</p>
      <p data-testid="profile-email">{user.email}</p>
      <p data-testid="profile-roles">{formatList(user.roles)}</p>
      <p data-testid="profile-permissions">{formatList(user.permissions)}</p>
    </div>
  );
}

export default ProfilePage;
