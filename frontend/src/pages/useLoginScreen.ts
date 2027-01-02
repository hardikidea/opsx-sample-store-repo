import { useState } from "react";
import { type AuthState } from "../auth/auth-state";
import { formatApiError } from "../api/client";
import { validateLoginCredentials } from "./login.model";

export function useLoginScreen(auth: AuthState) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [details, setDetails] = useState<{ path: string[]; message: string }[]>(
    []
  );

  const handleEmailChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setEmail(event.currentTarget.value);
  };

  const handlePasswordChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setPassword(event.currentTarget.value);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const validationError = validateLoginCredentials(email, password);
    if (validationError) {
      setError(validationError);
      setDetails([]);
      return;
    }
    setError("");
    setDetails([]);
    try {
      await auth.login(email, password);
    } catch (err) {
      const { message, details: errDetails } = formatApiError(
        err,
        "Invalid credentials"
      );
      setError(message);
      setDetails(errDetails ?? []);
    }
  };

  return {
    email,
    password,
    error,
    details,
    handleEmailChange,
    handlePasswordChange,
    handleSubmit,
  };
}
