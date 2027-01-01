import { z } from "zod";

export const registerSchema = z.object({
  body: z.object({
    email: z.string().email(),
    password: z.string().min(8),
  }),
});

export const loginSchema = z.object({
  body: z.object({
    email: z.string().email(),
    password: z.string().min(1),
  }),
});

export const refreshSchema = z.object({
  body: z.object({
    refreshToken: z.string().min(1),
  }),
});

export const passwordResetRequestSchema = z.object({
  body: z.object({
    email: z.string().email(),
  }),
});

export const passwordResetConfirmSchema = z.object({
  body: z.object({
    token: z.string().min(1),
    newPassword: z.string().min(8),
  }),
});

export const uuidParamsSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
});

export const userIdParamsSchema = z.object({
  params: z.object({
    userId: z.string().uuid(),
  }),
});

export const userIdRoleIdParamsSchema = z.object({
  params: z.object({
    userId: z.string().uuid(),
    roleId: z.string().uuid(),
  }),
});

export const userIdPermissionIdParamsSchema = z.object({
  params: z.object({
    userId: z.string().uuid(),
    permissionId: z.string().uuid(),
  }),
});
