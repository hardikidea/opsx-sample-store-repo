import { z } from "zod";

export const permissionsSchema = z.object({
  key: z.string().min(1, "Key is required"),
  resource: z.string().min(1, "Resource is required"),
  action: z.string().min(1, "Action is required"),
  scope: z.string().optional(),
  description: z.string().optional(),
});
