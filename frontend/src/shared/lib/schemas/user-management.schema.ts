import { z } from "zod";

export const assignRoleSchema = z.object({
  userId: z.string().min(1, "Invalid userId").uuid("Invalid userId"),
  roleId: z.string().min(1, "roleId is required"),
});

export const grantPermissionSchema = z.object({
  userId: z.string().min(1, "Invalid userId").uuid("Invalid userId"),
  permissionId: z.string().min(1, "permissionId is required"),
});
