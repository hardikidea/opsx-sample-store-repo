import { useState } from "react";
import { type AuthState } from "../../features/auth";
import { formatApiError } from "../../shared/lib/client";
import { z } from "zod";
import { useForm } from "../../shared/hooks/useForm";
import { loginSchema } from "../../shared/lib/schemas/login.schema";

type LoginValues = z.infer<typeof loginSchema>;

export function useLoginScreen(auth: AuthState) {
  const [error, setError] = useState("");
  const form = useForm({
    schema: loginSchema,
    defaultValues: { email: "", password: "" },
    onSubmit: async (values: LoginValues) => {
      await auth.login(values.email, values.password);
    },
  });

  const handleSubmit = async (event: React.FormEvent) => {
    setError("");
    try {
      await form.handleSubmit(event);
    } catch (err) {
      const { message, details: errDetails } = formatApiError(
        err,
        "Invalid credentials."
      );
      setError(message);
      if (errDetails) {
        for (const detail of errDetails) {
          const field = detail.path[0];
          if (field !== undefined) {
            form.setFieldError(field as keyof LoginValues, detail.message);
          }
        }
      }
    }
  };

  return {
    ...form,
    error,
    handleSubmit,
  };
}
