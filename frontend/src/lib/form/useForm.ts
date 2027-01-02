import { useCallback, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { z, type ZodTypeAny, ZodError } from "zod";

type FieldMeta = {
  name: string;
  value: string | undefined;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onBlur: () => void;
};

export function useForm<T extends ZodTypeAny>({
  schema,
  defaultValues,
  onSubmit,
}: {
  schema: T;
  defaultValues: z.infer<T>;
  onSubmit: (values: z.infer<T>) => void | Promise<void>;
}): {
  register: (name: keyof z.infer<T>) => FieldMeta;
  handleSubmit: (event: FormEvent) => Promise<boolean>;
  formState: { errors: Partial<Record<keyof z.infer<T>, string>> };
  setValue: (name: keyof z.infer<T>, value: unknown) => void;
  reset: () => void;
  setFieldError: (name: keyof z.infer<T>, message: string) => void;
} {
  const [values, setValues] = useState<z.infer<T>>(defaultValues);
  const valuesRef = useRef<z.infer<T>>(defaultValues);
  const [errors, setErrors] = useState<Partial<Record<keyof z.infer<T>, string>>>(
    {}
  );

  const validate = useCallback(
    (nextValues: z.infer<T>): Partial<Record<keyof z.infer<T>, string>> => {
      try {
        schema.parse(nextValues);
        return {};
      } catch (err) {
        if (err instanceof ZodError) {
          const fieldErrors: Partial<Record<keyof z.infer<T>, string>> = {};
          for (const issue of err.issues) {
            const field = issue.path[0];
            if (field !== undefined && fieldErrors[field as keyof z.infer<T>] === undefined) {
              fieldErrors[field as keyof z.infer<T>] = issue.message;
            }
          }
          return fieldErrors;
        }
        throw err;
      }
    },
    [schema]
  );

  const setValue = useCallback(
    (name: keyof z.infer<T>, value: unknown) => {
      const next = { ...(valuesRef.current as object), [name]: value } as z.infer<T>;
      valuesRef.current = next;
      setValues(next);
      setErrors(validate(next));
    },
    [validate]
  );

  const register = useCallback(
    (name: keyof z.infer<T>): FieldMeta => ({
      name: String(name),
      value: values[name] as string | undefined,
      onChange: (event) => setValue(name, event.currentTarget.value),
      onBlur: () => {
        setErrors(validate(valuesRef.current));
      },
    }),
    [values, setValue, validate]
  );

  const handleSubmit = async (event: FormEvent): Promise<boolean> => {
    event.preventDefault();
    try {
      const parsed = schema.parse(valuesRef.current);
      setErrors({});
      await onSubmit(parsed);
      return true;
    } catch (err) {
      if (err instanceof ZodError) {
        setErrors(validate(valuesRef.current));
        return false;
      }
      throw err;
    }
  };

  const reset = useCallback(() => {
    valuesRef.current = defaultValues;
    setValues(defaultValues);
    setErrors({});
  }, [defaultValues]);

  const setFieldError = useCallback(
    (name: keyof z.infer<T>, message: string) => {
      setErrors((prev) =>
        Object.assign({}, prev, { [name as string]: message }) as Partial<
          Record<keyof z.infer<T>, string>
        >
      );
    },
    []
  );

  return {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    reset,
    setFieldError,
  };
}
