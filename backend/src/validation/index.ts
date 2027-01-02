import { NextFunction, Request, Response, RequestHandler } from "express";
import { ZodObject, ZodSchema } from "zod";
import { ValidationError } from "../errors/app-error.js";

const targets = ["body", "query", "params"] as const;

export function validate(schema: ZodSchema): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction) => {
    const shape = (schema as ZodObject).shape as Record<string, ZodSchema | undefined>;
    const details: { path: string[]; message: string }[] = [];

    for (const target of targets) {
      const partSchema = shape[target];
      if (!partSchema) {
        continue;
      }
      const result = partSchema.safeParse(req[target]);
      if (!result.success) {
        for (const issue of result.error.issues) {
          details.push({
            path: issue.path.map((segment) => String(segment)),
            message: issue.message,
          });
        }
      }
    }

    if (details.length > 0) {
      next(new ValidationError("validation failed", details));
      return;
    }

    next();
  };
}
