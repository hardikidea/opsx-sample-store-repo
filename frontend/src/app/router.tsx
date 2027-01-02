import { type ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { type ApiClient } from "../shared/lib/client";
import { useAuth } from "../features/auth";
import { LoginPage } from "../pages/LoginPage";
import { ProfilePage } from "../pages/ProfilePage";
import { RolesPage } from "../pages/RolesPage";
import { PermissionsPage } from "../pages/PermissionsPage";
import { UserManagementPage } from "../pages/UserManagementPage";

export function RequireAuth({
  children,
}: {
  children: ReactNode;
}) {
  const auth = useAuth();
  const location = useLocation();
  if (!auth.isAuthenticated()) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  return <>{children}</>;
}

export function createRouter(client: ApiClient) {
  const routes = [
    { path: "/login", element: <LoginPage /> },
    {
      path: "/profile",
      element: (
        <RequireAuth>
          <ProfilePage client={client} />
        </RequireAuth>
      ),
    },
    {
      path: "/roles",
      element: (
        <RequireAuth>
          <RolesPage client={client} />
        </RequireAuth>
      ),
    },
    {
      path: "/permissions",
      element: (
        <RequireAuth>
          <PermissionsPage client={client} />
        </RequireAuth>
      ),
    },
    {
      path: "/users",
      element: (
        <RequireAuth>
          <UserManagementPage client={client} />
        </RequireAuth>
      ),
    },
  ];
  return routes;
}
