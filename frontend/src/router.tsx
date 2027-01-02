import { type ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { type ApiClient } from "./api/client";
import { type AuthState } from "./auth/auth-state";
import { LoginPage } from "./pages/LoginPage";
import { ProfilePage } from "./pages/ProfilePage";
import { RolesPage } from "./pages/RolesPage";
import { PermissionsPage } from "./pages/PermissionsPage";
import { UserManagementPage } from "./pages/UserManagementPage";

export function RequireAuth({
  auth,
  children,
}: {
  auth: AuthState;
  children: ReactNode;
}) {
  const location = useLocation();
  if (!auth.isAuthenticated()) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  return <>{children}</>;
}

export function createRouter(client: ApiClient, auth: AuthState) {
  const routes = [
    { path: "/login", element: <LoginPage auth={auth} /> },
    {
      path: "/profile",
      element: (
        <RequireAuth auth={auth}>
          <ProfilePage client={client} />
        </RequireAuth>
      ),
    },
    {
      path: "/roles",
      element: (
        <RequireAuth auth={auth}>
          <RolesPage client={client} />
        </RequireAuth>
      ),
    },
    {
      path: "/permissions",
      element: (
        <RequireAuth auth={auth}>
          <PermissionsPage client={client} />
        </RequireAuth>
      ),
    },
    {
      path: "/users",
      element: (
        <RequireAuth auth={auth}>
          <UserManagementPage client={client} />
        </RequireAuth>
      ),
    },
  ];
  return routes;
}
