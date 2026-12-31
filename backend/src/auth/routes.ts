import { Router } from "express";
import express from "express";
import { UserService } from "./services/user.service.js";
import { TokenService } from "./token.service.js";
import { MfaService } from "./services/mfa.service.js";
import { RefreshTokenRepository } from "./repositories/refresh-token.repository.js";
import { PasswordResetRepository } from "./repositories/password-reset.repository.js";
import { AuthController } from "./controllers/auth.controller.js";
import { MfaController } from "./controllers/mfa.controller.js";
import { requireAuth } from "./middleware/requireAuth.js";
import { requireMfa } from "./middleware/requireMfa.js";
import { requireRole } from "./middleware/requireRole.js";

export function authRouter(
  userService: UserService,
  tokenService: TokenService,
  mfaService: MfaService,
  refreshTokenRepo: RefreshTokenRepository,
  passwordResetRepo: PasswordResetRepository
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

  router.use(express.json());

  router.post("/register", authController.register);
  router.post("/login", authController.login);
  router.post("/refresh", authController.refresh);
  router.post("/logout", authController.logout);
  router.post("/password-reset/request", authController.passwordResetRequest);
  router.post("/password-reset/confirm", authController.passwordResetConfirm);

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

  return router;
}
