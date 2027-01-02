import { useCallback, useState } from "react";
import { type ApiClient, formatApiError } from "../../shared/lib/client";
import { formatList } from "./profile.model";

type User = {
  id: string;
  email: string;
  roles: string[];
  permissions: string[];
};

export function useProfileScreen(client: ApiClient) {
  const [user, setUser] = useState<User | null>(null);
  const [error, setError] = useState("");

  const loadUser = useCallback(() => {
    client
      .get<User>("/auth/me")
      .then((data) => setUser(data))
      .catch((err) => setError(formatApiError(err, "Failed to load profile").message));
  }, [client]);

  return { user, error, loadUser, formatList };
}
