import { AuthState } from "../auth/auth-state";
import { useLoginScreen } from "./useLoginScreen";

type Props = {
  auth: AuthState;
};

export function LoginPage({ auth }: Props) {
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
