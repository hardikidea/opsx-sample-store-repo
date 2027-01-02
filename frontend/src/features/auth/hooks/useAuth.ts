import { useContext } from "react";
import { type AuthState } from "../store/auth-state";
import { AuthContext } from "../auth-context";

export function useAuth(): AuthState {
  const auth = useContext(AuthContext);
  if (!auth) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return auth;
}
