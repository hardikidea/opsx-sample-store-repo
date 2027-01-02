import { useAuth } from "../auth/auth-context";
import { useLoginScreen } from "./useLoginScreen";

export function LoginPage() {
  const auth = useAuth();
  const {
    email,
    password,
    error,
    handleEmailChange,
    handlePasswordChange,
    handleSubmit,
  } = useLoginScreen(auth);

  return (
    <form data-testid="login-form" onSubmit={handleSubmit}>
      <label>
        Email
        <input
          data-testid="email-input"
          value={email}
          onChange={handleEmailChange}
        />
      </label>
      <label>
        Password
        <input
          data-testid="password-input"
          type="password"
          value={password}
          onChange={handlePasswordChange}
        />
      </label>
      <button type="submit" data-testid="login-button">
        Log in
      </button>
      {error && <p data-testid="login-error">{error}</p>}
    </form>
  );
}

export default LoginPage;
