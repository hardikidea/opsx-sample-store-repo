import { Router } from "express";
import express from "express";
import { UserService } from "./services/user.service.js";
import { TokenService } from "./token.service.js";
import { MfaService } from "./services/mfa.service.js";
import { RefreshTokenRepository } from "./repositories/refresh-token.repository.js";
import { PasswordResetRepository } from "./repositories/password-reset.repository.js";
import { AuthController } from "./controllers/auth.controller.js";
import { MfaController } from "./controllers/mfa.controller.js";
import { RbacController } from "./controllers/rbac.controller.js";
import { RoleService } from "./services/role.service.js";
import { PermissionService } from "./services/permission.service.js";
import { UserRoleService } from "./services/user-role.service.js";
import { UserPermissionService } from "./services/user-permission.service.js";
import { RoleRepository } from "./repositories/role.repository.js";
import { PermissionRepository } from "./repositories/permission.repository.js";
import { UserRoleRepository } from "./repositories/user-role.repository.js";
import { UserPermissionRepository } from "./repositories/user-permission.repository.js";
import { requireAuth } from "./middleware/requireAuth.js";
import { requireMfa } from "./middleware/requireMfa.js";
import { requireRole } from "./middleware/requireRole.js";
import { validate } from "../validation/index.js";
import {
  registerSchema,
  loginSchema,
  refreshSchema,
  passwordResetRequestSchema,
  passwordResetConfirmSchema,
  uuidParamsSchema,
  userIdParamsSchema,
  userIdRoleIdParamsSchema,
  userIdPermissionIdParamsSchema,
} from "../validation/schemas.js";

export function authRouter(
  userService: UserService,
  tokenService: TokenService,
  mfaService: MfaService,
  refreshTokenRepo: RefreshTokenRepository,
  passwordResetRepo: PasswordResetRepository,
  roleRepo: RoleRepository,
  permRepo: PermissionRepository,
  userRoleRepo: UserRoleRepository,
  userPermRepo: UserPermissionRepository
): Router {
  const router = Router();
  const authController = new AuthController(
    userService,
    tokenService,
    mfaService,
    refreshTokenRepo,
    passwordResetRepo
  );
  const mfaController = new MfaController(mfaService);
  const roleService = new RoleService(roleRepo);
  const permissionService = new PermissionService(permRepo);
  const userRoleService = new UserRoleService(userRoleRepo, roleRepo);
  const userPermissionService = new UserPermissionService(
    userPermRepo,
    permRepo
  );
  const rbacController = new RbacController(
    roleService,
    permissionService,
    userRoleService,
    userPermissionService
  );

  router.use(express.json());

  router.post("/register", validate(registerSchema), authController.register);
  router.post("/login", validate(loginSchema), authController.login);
  router.post("/refresh", validate(refreshSchema), authController.refresh);
  router.post("/logout", authController.logout);
  router.post(
    "/password-reset/request",
    validate(passwordResetRequestSchema),
    authController.passwordResetRequest
  );
  router.post(
    "/password-reset/confirm",
    validate(passwordResetConfirmSchema),
    authController.passwordResetConfirm
  );

  router.post("/mfa/enroll", requireAuth(tokenService), mfaController.enroll);
  router.post(
    "/mfa/verify",
    requireAuth(tokenService),
    mfaController.verify
  );

  router.get("/me", requireAuth(tokenService), authController.me);

  router.get(
    "/mfa-protected",
    requireAuth(tokenService),
    requireMfa(),
    (_req, res) => {
      res.status(200).json({ ok: true });
    }
  );

  router.get(
    "/admin",
    requireAuth(tokenService),
    requireRole(["admin"]),
    (_req, res) => {
      res.status(200).json({ ok: true });
    }
  );

  // RBAC management API
  router.post(
    "/rbac/roles",
    requireAuth(tokenService),
    requireRole(["admin"]),
    rbacController.createRole
  );
  router.get(
    "/rbac/roles",
    requireAuth(tokenService),
    requireRole(["admin"]),
    rbacController.listRoles
  );
  router.get(
    "/rbac/roles/:id",
    requireAuth(tokenService),
    requireRole(["admin"]),
    validate(uuidParamsSchema),
    rbacController.getRole
  );
  router.patch(
    "/rbac/roles/:id",
    requireAuth(tokenService),
    requireRole(["admin"]),
    validate(uuidParamsSchema),
    rbacController.updateRole
  );
  router.delete(
    "/rbac/roles/:id",
    requireAuth(tokenService),
    requireRole(["admin"]),
    validate(uuidParamsSchema),
    rbacController.deleteRole
  );

  router.post(
    "/rbac/permissions",
    requireAuth(tokenService),
    requireRole(["admin"]),
    rbacController.createPermission
  );
  router.get(
    "/rbac/permissions",
    requireAuth(tokenService),
    requireRole(["admin"]),
    rbacController.listPermissions
  );

  router.post(
    "/rbac/users/:userId/roles",
    requireAuth(tokenService),
    requireRole(["admin"]),
    validate(userIdParamsSchema),
    rbacController.assignRoleToUser
  );
  router.delete(
    "/rbac/users/:userId/roles/:roleId",
    requireAuth(tokenService),
    requireRole(["admin"]),
    validate(userIdRoleIdParamsSchema),
    rbacController.revokeRoleFromUser
  );
  router.get(
    "/rbac/users/:userId/roles",
    requireAuth(tokenService),
    requireRole(["admin"]),
    validate(userIdParamsSchema),
    rbacController.getUserRoles
  );

  router.post(
    "/rbac/users/:userId/permissions",
    requireAuth(tokenService),
    requireRole(["admin"]),
    validate(userIdParamsSchema),
    rbacController.grantPermissionToUser
  );
  router.delete(
    "/rbac/users/:userId/permissions/:permissionId",
    requireAuth(tokenService),
    requireRole(["admin"]),
    validate(userIdPermissionIdParamsSchema),
    rbacController.revokePermissionFromUser
  );
  router.get(
    "/rbac/users/:userId/permissions",
    requireAuth(tokenService),
    requireRole(["admin"]),
    validate(userIdParamsSchema),
    rbacController.getUserPermissions
  );

  return router;
}
