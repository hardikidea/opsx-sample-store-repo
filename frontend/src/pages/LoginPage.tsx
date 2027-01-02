import { useAuth } from "../auth/auth-context";
import { useLoginScreen } from "./useLoginScreen";

export function LoginPage() {
  const auth = useAuth();
  const { register, handleSubmit, formState, error } = useLoginScreen(auth);
  const { errors } = formState;

  return (
    <form data-testid="login-form" onSubmit={handleSubmit}>
      <label>
        Email
        <input
          data-testid="email-input"
          {...register("email")}
        />
        {errors.email && <p data-testid="email-error">{errors.email}</p>}
      </label>
      <label>
        Password
        <input
          data-testid="password-input"
          type="password"
          {...register("password")}
        />
        {errors.password && <p data-testid="password-error">{errors.password}</p>}
      </label>
      <button type="submit" data-testid="login-button">
        Log in
      </button>
      {error && <p data-testid="login-error">{error}</p>}
    </form>
  );
}

export default LoginPage;
