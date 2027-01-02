import { createContext, useContext, useState, type ReactNode } from "react";
import { TokenStorage } from "./storage";
import { type ApiClient } from "../shared/lib/client";
import { createAuthState, type AuthState } from "./auth-state";

interface AuthProviderProps {
  children: ReactNode;
  client: ApiClient;
  storage: TokenStorage;
  onNavigate: (to: string) => void;
}

const AuthContext = createContext<AuthState | undefined>(undefined);

export function AuthProvider({ children, client, storage, onNavigate }: AuthProviderProps) {
  const [auth] = useState(() => createAuthState({ client, storage, onNavigate }));

  return (
    <AuthContext.Provider value={auth}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthState {
  const auth = useContext(AuthContext);
  if (!auth) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return auth;
}
