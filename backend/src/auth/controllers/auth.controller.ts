import { Request, Response } from "express";
import { AuthRequest } from "../middleware/types.js";
import { UserService } from "../services/user.service.js";
import { TokenService } from "../token.service.js";
import { MfaService } from "../services/mfa.service.js";
import { RefreshTokenRepository } from "../repositories/refresh-token.repository.js";
import { PasswordResetRepository } from "../repositories/password-reset.repository.js";
import { ConflictError, UnauthorizedError } from "../../errors/app-error.js";
import { AuditEmitter, createAuditEmitter } from "../../audit/audit-emitter.js";

const REFRESH_TOKEN_TTL_MS = 24 * 60 * 60 * 1000; // 1 day
const PASSWORD_RESET_TTL_MS = 15 * 60 * 1000; // 15 minutes

export class AuthController {
  private readonly userService: UserService;
  private readonly tokenService: TokenService;
  private readonly mfaService: MfaService;
  private readonly refreshTokenRepo: RefreshTokenRepository;
  private readonly passwordResetRepo: PasswordResetRepository;
  private readonly _audit: AuditEmitter;

  constructor(
    userService: UserService,
    tokenService: TokenService,
    mfaService: MfaService,
    refreshTokenRepo: RefreshTokenRepository,
    passwordResetRepo: PasswordResetRepository,
    auditEmitter: AuditEmitter = createAuditEmitter()
  ) {
    this.userService = userService;
    this.tokenService = tokenService;
    this.mfaService = mfaService;
    this.refreshTokenRepo = refreshTokenRepo;
    this.passwordResetRepo = passwordResetRepo;
    this._audit = auditEmitter;
  }

  private _auditEvent(
    event: string,
    action: string,
    resource: string,
    outcome: "success" | "failure",
    actorId: string | null,
    actorEmail: string | null,
    resourceId: string | null,
    metadata: Record<string, unknown> = {}
  ): void {
    this._audit.emit({
      event,
      actorId,
      actorEmail,
      action,
      resource,
      resourceId,
      outcome,
      metadata,
      timestamp: new Date().toISOString(),
    });
  }

  register = async (req: Request, res: Response): Promise<void> => {
    const { email, password } = req.body as { email: string; password: string };

    try {
      const user = await this.userService.createUser(email, password);
      const accessToken = this.tokenService.issueAccessToken({
        sub: user.id,
        roles: [user.role],
        permissions: [],
      });
      const refreshToken = this.tokenService.issueRefreshToken();
      const tokenHash = await this.tokenService.hashRefreshToken(refreshToken);
      await this.refreshTokenRepo.create(
        user.id,
        tokenHash,
        user.id,
        new Date(Date.now() + REFRESH_TOKEN_TTL_MS)
      );

      this._auditEvent(
        "auth.register",
        "register",
        "auth",
        "success",
        user.id,
        email,
        user.id,
        { userId: user.id }
      );

      res.status(201).json({
        user: { id: user.id, email: user.email },
        accessToken,
        refreshToken,
      });
    } catch (err: unknown) {
      if (err instanceof Error && err.message === "email already registered") {
        this._auditEvent(
          "auth.register",
          "register",
          "auth",
          "failure",
          null,
          email,
          null,
          { reason: "email already registered" }
        );
        throw new ConflictError("email already registered");
      }
      throw err;
    }
  };

  login = async (req: Request, res: Response): Promise<void> => {
    const { email, password, mfaCode } = req.body as {
      email: string;
      password: string;
      mfaCode?: string;
    };

    const valid = await this.userService.validatePassword(email, password);
    if (!valid) {
      this._auditEvent(
        "auth.login",
        "login",
        "auth",
        "failure",
        null,
        email,
        null,
        { reason: "invalid credentials" }
      );
      throw new UnauthorizedError("invalid credentials");
    }

    const user = await this.userService.findUserByEmail(email);
    if (!user) {
      this._auditEvent(
        "auth.login",
        "login",
        "auth",
        "failure",
        null,
        email,
        null,
        { reason: "user not found" }
      );
      res.status(401).json({ error: "invalid credentials" });
      return;
    }

    // Check MFA enrollment
    const enrolled = await this.mfaService.isEnrolled(user.id);
    let mfaVerified = false;
    if (enrolled) {
      if (!mfaCode) {
        res.status(200).json({ mfaRequired: true });
        return;
      }
      const verified = await this.mfaService.verifyMfaCode(user.id, mfaCode);
      if (!verified.success) {
        this._auditEvent(
          "auth.login",
          "login",
          "auth",
          "failure",
          user.id,
          email,
          user.id,
          { reason: "invalid mfa code", mfaVerified: false }
        );
        res.status(401).json({ error: "invalid or expired MFA code" });
        return;
      }
      mfaVerified = true;
    }

    const accessToken = this.tokenService.issueAccessToken({
      sub: user.id,
      roles: [user.role],
      permissions: [],
      ...(mfaVerified ? { mfaVerified: true } : {}),
    });
    const refreshToken = this.tokenService.issueRefreshToken();
    const tokenHash = await this.tokenService.hashRefreshToken(refreshToken);
    await this.refreshTokenRepo.create(
      user.id,
      tokenHash,
      user.id,
      new Date(Date.now() + REFRESH_TOKEN_TTL_MS)
    );

    this._auditEvent(
      "auth.login",
      "login",
      "auth",
      "success",
      user.id,
      email,
      user.id,
      { mfaVerified, enrolled }
    );

    res.status(200).json({
      accessToken,
      refreshToken,
      ...(enrolled && !mfaVerified ? { mfaRequired: true } : {}),
    });
  };

  refresh = async (req: Request, res: Response): Promise<void> => {
    const { refreshToken } = req.body as { refreshToken: string };

    if (!refreshToken) {
      res.status(401).json({ error: "refresh token required" });
      return;
    }

    const tokenHash = await this.tokenService.hashRefreshToken(refreshToken);
    const newRefreshToken = this.tokenService.issueRefreshToken();
    const newTokenHash = await this.tokenService.hashRefreshToken(newRefreshToken);

    const rotated = await this.refreshTokenRepo.rotateToken(
      tokenHash,
      newTokenHash,
      new Date(Date.now() + REFRESH_TOKEN_TTL_MS)
    );

    if (!rotated) {
      res.status(401).json({ error: "token revoked or expired" });
      return;
    }

    const user = await this.userService.findUserById(rotated.userId);
    if (!user) {
      res.status(401).json({ error: "user not found" });
      return;
    }

    const mfaVerified = await this.mfaService.isMfaVerified(user.id);

    const accessToken = this.tokenService.issueAccessToken({
      sub: user.id,
      roles: [user.role],
      permissions: [],
      ...(mfaVerified ? { mfaVerified: true } : {}),
    });

    res.status(200).json({
      accessToken,
      refreshToken: newRefreshToken,
    });
  };

  passwordResetRequest = async (req: Request, res: Response): Promise<void> => {
    const { email } = req.body as { email: string };

    // Don't reveal whether email exists — always return 200
    const user = await this.userService.findUserByEmail(email);
    if (user) {
      const token = this.tokenService.issueRefreshToken();
      const tokenHash = await this.tokenService.hashRefreshToken(token);
      await this.passwordResetRepo.create(
        user.id,
        tokenHash,
        new Date(Date.now() + PASSWORD_RESET_TTL_MS)
      );
      // Revoke all existing sessions/refresh tokens at request time (spec AC16)
      await this.refreshTokenRepo.revokeAllForUser(user.id);
      // In production, send token via email here
    }

    this._auditEvent(
      "auth.password-reset-request",
      "password-reset-request",
      "auth",
      user ? "success" : "failure",
      user?.id ?? null,
      email,
      user?.id ?? null
    );

    res.status(200).json({ ok: true });
  };

  passwordResetConfirm = async (req: Request, res: Response): Promise<void> => {
    const { token, newPassword } = req.body as {
      token: string;
      newPassword: string;
    };

    if (!token || !newPassword) {
      this._auditEvent(
        "auth.password-reset-confirm",
        "password-reset-confirm",
        "auth",
        "failure",
        null,
        null,
        null,
        { reason: "missing token or new password" }
      );
      res.status(401).json({ error: "reset token invalid or expired" });
      return;
    }

    const tokenHash = await this.tokenService.hashRefreshToken(token);
    const record = await this.passwordResetRepo.findByHash(tokenHash);

    if (!record || record.usedAt || record.expiresAt < new Date()) {
      this._auditEvent(
        "auth.password-reset-confirm",
        "password-reset-confirm",
        "auth",
        "failure",
        null,
        null,
        null,
        { reason: "invalid or expired token" }
      );
      res.status(401).json({ error: "reset token invalid or expired" });
      return;
    }

    let actorEmail: string | null = null;
    try {
      // Look up email from userId to change the password
      actorEmail = await this.lookupEmailByUserId(record.userId);
      await this.userService.updatePassword(actorEmail, newPassword);
    } catch {
      // User deleted between reset request and confirm — token still valid,
      // but no account to reset. Return 401 instead of 500.
      this._auditEvent(
        "auth.password-reset-confirm",
        "password-reset-confirm",
        "auth",
        "failure",
        record.userId,
        null,
        record.userId,
        { reason: "user not found" }
      );
      res.status(401).json({ error: "reset token invalid or expired" });
      return;
    }

    // Mark the reset token used only after the password has been changed,
    // so a failed password change leaves the token available for retry.
    await this.passwordResetRepo.markUsed(tokenHash);

    // Revoke all existing sessions/refresh tokens after password reset
    await this.refreshTokenRepo.revokeAllForUser(record.userId);

      this._auditEvent(
        "auth.password-reset-confirm",
        "password-reset-confirm",
        "auth",
        "success",
        record.userId,
        actorEmail,
        record.userId
      );

    res.status(200).json({ ok: true });
  };

  private async lookupEmailByUserId(userId: string): Promise<string> {
    const user = await this.userService.findUserById(userId);
    if (!user) {
      throw new Error("user not found");
    }
    return user.email;
  }

  logout = async (req: Request, res: Response): Promise<void> => {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith("Bearer ")) {
      const token = authHeader.slice(7);
      try {
        const payload = this.tokenService.verifyAccessToken(token);
        await this.refreshTokenRepo.revokeAllForUser(payload.sub);
      } catch {
        // Token invalid — still return 200 (logout is idempotent)
      }
    }

    let actorId: string | null = null;
    if (authHeader && authHeader.startsWith("Bearer ")) {
      try {
        const payload = this.tokenService.verifyAccessToken(authHeader.slice(7));
        actorId = payload.sub;
      } catch {
        // token invalid — actor stays null
      }
    }

    this._auditEvent("auth.logout", "logout", "auth", "success", actorId, null, actorId);

    res.status(200).json({ ok: true });
  };

  me = async (req: AuthRequest, res: Response): Promise<void> => {
    if (!req.user) {
      res.status(401).json({ error: "authentication required" });
      return;
    }

    const user = await this.userService.findUserById(req.user.sub);
    if (!user) {
      res.status(401).json({ error: "user not found" });
      return;
    }

    const mfaEnrolled = await this.mfaService.isEnrolled(user.id);

    res.status(200).json({
      user: {
        id: user.id,
        email: user.email,
        roles: req.user?.roles ?? [user.role],
        permissions: req.user?.permissions ?? [],
        mfaEnrolled,
      },
    });
  };
}
