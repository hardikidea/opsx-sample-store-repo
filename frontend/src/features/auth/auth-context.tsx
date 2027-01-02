import { createContext, useState, type ReactNode } from "react";
import { TokenStorage } from "./services/storage";
import { type ApiClient } from "../../shared/lib/client";
import { createAuthState, type AuthState } from "./store/auth-state";

interface AuthProviderProps {
  children: ReactNode;
  client: ApiClient;
  storage: TokenStorage;
  onNavigate: (to: string) => void;
}

export const AuthContext = createContext<AuthState | undefined>(undefined);

export function AuthProvider({ children, client, storage, onNavigate }: AuthProviderProps) {
  const [auth] = useState(() => createAuthState({ client, storage, onNavigate }));

  return (
    <AuthContext.Provider value={auth}>
      {children}
    </AuthContext.Provider>
  );
}
