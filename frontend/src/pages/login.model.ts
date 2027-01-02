export function validateLoginCredentials(
  email: string,
  password: string
): string | null {
  if (!email) return "Email is required";
  if (!password) return "Password is required";
  return null;
}
