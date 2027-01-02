import { describe, it, expect, vi } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { ApiError } from "../../api/client";
import { z } from "zod";
import { useForm } from "./useForm";

const loginSchema = z.object({
  email: z.string().min(1, "Email is required").email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

type LoginValues = z.infer<typeof loginSchema>;

function renderForm(options?: {
  schema?: typeof loginSchema;
  defaultValues?: LoginValues;
  onSubmit?: (values: LoginValues) => void | Promise<void>;
}) {
  const {
    schema = loginSchema,
    defaultValues = { email: "", password: "" },
    onSubmit = vi.fn(),
  } = options ?? {};
  const utils = renderHook(() => useForm({ schema, defaultValues, onSubmit }));
  return { ...utils, onSubmit };
}

const submitEvent = {
  preventDefault: vi.fn(),
} as unknown as React.FormEvent;

describe("useForm", () => {
  it("sets a field error on change and clears it when valid", () => {
    const { result } = renderForm();
    act(() => {
      result.current.setValue("email", "not-an-email");
    });
    expect(result.current.formState.errors.email).toBe("Invalid email address");
    act(() => {
      result.current.setValue("email", "a@b.com");
    });
    expect(result.current.formState.errors.email).toBeUndefined();
  });

  it("clears a sibling field error when the changed field becomes valid", () => {
    const { result } = renderForm();
    act(() => {
      result.current.setValue("email", "a@b.com");
      result.current.setValue("password", "");
    });
    expect(result.current.formState.errors.password).toBe("Password is required");
    act(() => {
      result.current.setValue("password", "secret1");
    });
    expect(result.current.formState.errors.password).toBeUndefined();
    expect(result.current.formState.errors.email).toBeUndefined();
  });

  it("does not call onSubmit and populates errors on invalid submit", async () => {
    const { result, onSubmit } = renderForm();
    await act(async () => {
      await result.current.handleSubmit(submitEvent);
    });
    expect(onSubmit).not.toHaveBeenCalled();
    expect(result.current.formState.errors.email).toBe("Email is required");
    expect(result.current.formState.errors.password).toBe("Password is required");
  });

  it("calls onSubmit with validated values on valid submit", async () => {
    const { result, onSubmit } = renderForm();
    act(() => {
      result.current.setValue("email", "a@b.com");
      result.current.setValue("password", "secret1");
    });
    await act(async () => {
      await result.current.handleSubmit(submitEvent);
    });
    expect(submitEvent.preventDefault).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledWith({
      email: "a@b.com",
      password: "secret1",
    });
  });

  it("propagates errors thrown by onSubmit so callers can map server details", async () => {
    const details = [{ path: ["email"], message: "Email already registered" }];
    const onSubmit = vi.fn().mockRejectedValue(
      new ApiError(400, "validation failed", "VALIDATION_ERROR", details)
    );
    const { result } = renderForm({ onSubmit });
    act(() => {
      result.current.setValue("email", "a@b.com");
      result.current.setValue("password", "secret1");
    });
    await expect(
      act(async () => {
        await result.current.handleSubmit(submitEvent);
      })
    ).rejects.toThrow(ApiError);
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(result.current.formState.errors.email).toBeUndefined();
  });

  it("setFieldError sets a field error and reset clears errors and restores defaults", () => {
    const { result } = renderForm();
    act(() => {
      result.current.setValue("email", "a@b.com");
      result.current.setFieldError("email", "custom server message");
    });
    expect(result.current.formState.errors.email).toBe("custom server message");
    act(() => {
      result.current.reset();
    });
    expect(result.current.formState.errors.email).toBeUndefined();
    expect(result.current.register("email").value).toBe("");
  });

  it("onBlur re-validates the field and clears its error when valid", () => {
    const { result } = renderForm();
    act(() => {
      result.current.setValue("email", "not-an-email");
    });
    expect(result.current.formState.errors.email).toBe("Invalid email address");
    act(() => {
      result.current.register("email").onBlur();
    });
    expect(result.current.formState.errors.email).toBe("Invalid email address");
    act(() => {
      result.current.setValue("email", "a@b.com");
      result.current.register("email").onBlur();
    });
    expect(result.current.formState.errors.email).toBeUndefined();
  });

  it("setValue updates only the changed field's error and leaves siblings", () => {
    const { result } = renderForm();
    act(() => {
      result.current.setValue("email", "a@b.com");
      result.current.setValue("password", "");
    });
    expect(result.current.formState.errors.password).toBe("Password is required");
    expect(result.current.formState.errors.email).toBeUndefined();
    act(() => {
      result.current.setValue("password", "secret1");
    });
    expect(result.current.formState.errors.password).toBeUndefined();
    expect(result.current.formState.errors.email).toBeUndefined();
  });

  it("handleSubmit rethrows non-ZodError errors thrown by onSubmit", async () => {
    const onSubmit = vi.fn().mockRejectedValue(new Error("boom"));
    const { result } = renderForm({ onSubmit });
    act(() => {
      result.current.setValue("email", "a@b.com");
      result.current.setValue("password", "secret1");
    });
    await expect(
      act(async () => {
        await result.current.handleSubmit(submitEvent);
      })
    ).rejects.toThrow("boom");
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });
});
