import { describe, it, expect, beforeEach } from "vitest";
import { AuthController } from "../controllers/auth.controller.js";
import { TokenService } from "../token.service.js";
import { MfaService } from "../services/mfa.service.js";
import { UserService } from "../services/user.service.js";
import { InMemoryUserRepository } from "./in-memory-user.repository.js";
import { InMemoryMfaRepository } from "./in-memory-mfa.repository.js";
import { InMemoryRefreshTokenRepository } from "./in-memory-refresh-token.repository.js";
import { InMemoryPasswordResetRepository } from "./in-memory-password-reset.repository.js";
import { ConflictError, UnauthorizedError } from "../../errors/app-error.js";
import { AuditEmitter, type AuditEvent } from "../../audit/audit-emitter.js";

function jsonRes() {
  let statusCode = 200;
  let body: any = null;
  return {
    status(code: number) {
      statusCode = code;
      return this;
    },
    json(payload: any) {
      body = payload;
      return this;
    },
    get statusCode() {
      return statusCode;
    },
    get body() {
      return body;
    },
  } as any;
}

describe("AuthController", () => {
  let userRepo: InMemoryUserRepository;
  let mfaRepo: InMemoryMfaRepository;
  let refreshTokenRepo: InMemoryRefreshTokenRepository;
  let passwordResetRepo: InMemoryPasswordResetRepository;
  let userService: UserService;
  let tokenService: TokenService;
  let mfaService: MfaService;
  let controller: AuthController;

  beforeEach(() => {
    userRepo = new InMemoryUserRepository();
    mfaRepo = new InMemoryMfaRepository();
    refreshTokenRepo = new InMemoryRefreshTokenRepository();
    passwordResetRepo = new InMemoryPasswordResetRepository();
    userService = new UserService(userRepo);
    tokenService = TokenService.createNull("test-secret-key-do-not-use-in-production");
    mfaService = MfaService.createNull(mfaRepo);
    controller = new AuthController(
      userService,
      tokenService,
      mfaService,
      refreshTokenRepo,
      passwordResetRepo
    );
  });

  describe("register", () => {
    it("returns 201 on successful registration", async () => {
      const req: any = { body: { email: "alice@example.com", password: "secret123" } };
      const res = jsonRes();
      await controller.register(req, res);
      expect(res.statusCode).toBe(201);
      expect(res.body.user.email).toBe("alice@example.com");
      expect(res.body.accessToken).toBeDefined();
      expect(res.body.refreshToken).toBeDefined();
    });

    it("throws ConflictError on duplicate email", async () => {
      await userService.createUser("alice@example.com", "secret123");
      const req: any = { body: { email: "alice@example.com", password: "secret123" } };
      const res = jsonRes();
      await expect(controller.register(req, res)).rejects.toMatchObject({
        statusCode: 409,
        code: "CONFLICT",
      });
    });
  });

  describe("login", () => {
    beforeEach(async () => {
      await userService.createUser("alice@example.com", "password123");
    });

    it("issues tokens for valid credentials", async () => {
      const req: any = { body: { email: "alice@example.com", password: "password123" } };
      const res = jsonRes();
      await controller.login(req, res);
      expect(res.statusCode).toBe(200);
      expect(res.body.accessToken).toBeDefined();
      expect(res.body.refreshToken).toBeDefined();
    });

    it("throws UnauthorizedError for invalid credentials", async () => {
      const req: any = { body: { email: "alice@example.com", password: "wrong" } };
      const res = jsonRes();
      await expect(controller.login(req, res)).rejects.toMatchObject({
        statusCode: 401,
        code: "UNAUTHORIZED",
      });
    });

    it("throws UnauthorizedError for unknown email", async () => {
      const req: any = { body: { email: "none@example.com", password: "password123" } };
      const res = jsonRes();
      await expect(controller.login(req, res)).rejects.toMatchObject({
        statusCode: 401,
        code: "UNAUTHORIZED",
      });
    });
  });

  describe("refresh", () => {
    it("returns 401 for invalid refresh token", async () => {
      const req: any = { body: { refreshToken: "not-a-stubbed-token" } };
      const res = jsonRes();
      await controller.refresh(req, res);
      expect(res.statusCode).toBe(401);
    });

    it("returns 401 for missing refresh token", async () => {
      const req: any = { body: {} };
      const res = jsonRes();
      await controller.refresh(req, res);
      expect(res.statusCode).toBe(401);
    });
  });

  describe("logout", () => {
    it("returns 200 without authentication header", async () => {
      const req: any = { headers: {} };
      const res = jsonRes();
      await controller.logout(req, res);
      expect(res.statusCode).toBe(200);
    });

    it("returns 200 with an invalid token (idempotent logout)", async () => {
      const req: any = { headers: { authorization: "Bearer invalid-token" } };
      const res = jsonRes();
      await controller.logout(req, res);
      expect(res.statusCode).toBe(200);
    });
  });

  describe("me", () => {
    it("returns 401 when no user on request", async () => {
      const req: any = { user: undefined, headers: {} };
      const res = jsonRes();
      await controller.me(req, res);
      expect(res.statusCode).toBe(401);
    });
  });
});

describe("AuthController audit events", () => {
  let events: AuditEvent[];
  let emitter: AuditEmitter;
  let controller: AuthController;
  let userService: UserService;
  let tokenService: TokenService;
  let mfaRepo: InMemoryMfaRepository;
  let passwordResetRepo: InMemoryPasswordResetRepository;

  function emittedEvent(event: string): AuditEvent | undefined {
    return events.find((e) => e.event === event);
  }

  async function buildController(): Promise<void> {
    events = [];
    emitter = AuditEmitter.createNull({ events });
    const userRepo = new InMemoryUserRepository();
    mfaRepo = new InMemoryMfaRepository();
    const refreshTokenRepo = new InMemoryRefreshTokenRepository();
    passwordResetRepo = new InMemoryPasswordResetRepository();
    userService = new UserService(userRepo);
    tokenService = TokenService.createNull("test-secret-key-do-not-use-in-production");
    const mfaService = MfaService.createNull(mfaRepo);
    controller = new AuthController(
      userService,
      tokenService,
      mfaService,
      refreshTokenRepo,
      passwordResetRepo,
      emitter
    );
  }

  beforeEach(async () => {
    await buildController();
  });

  it("register success emits auth.register", async () => {
    const req: any = { body: { email: "alice@example.com", password: "secret123" } };
    const res = jsonRes();
    await controller.register(req, res);
    expect(res.statusCode).toBe(201);
    const emitted = emittedEvent("auth.register");
    expect(emitted).toBeDefined();
    expect(emitted!.outcome).toBe("success");
    expect(emitted!.actorEmail).toBe("alice@example.com");
    expect(emitted!.actorId).toBeDefined();
  });

  it("register conflict emits auth.register with failure outcome", async () => {
    await userService.createUser("alice@example.com", "secret123");
    const req: any = { body: { email: "alice@example.com", password: "secret123" } };
    const res = jsonRes();
    await expect(controller.register(req, res)).rejects.toMatchObject({
      statusCode: 409,
    });
    const emitted = emittedEvent("auth.register");
    expect(emitted).toBeDefined();
    expect(emitted!.outcome).toBe("failure");
    expect(emitted!.actorEmail).toBe("alice@example.com");
  });

  it("login success emits auth.login", async () => {
    await userService.createUser("alice@example.com", "password123");
    const req: any = { body: { email: "alice@example.com", password: "password123" } };
    const res = jsonRes();
    await controller.login(req, res);
    expect(res.statusCode).toBe(200);
    const emitted = emittedEvent("auth.login");
    expect(emitted).toBeDefined();
    expect(emitted!.outcome).toBe("success");
    expect(emitted!.actorEmail).toBe("alice@example.com");
  });

  it("login invalid credentials emits auth.login with failure outcome", async () => {
    const req: any = { body: { email: "alice@example.com", password: "wrong" } };
    const res = jsonRes();
    await expect(controller.login(req, res)).rejects.toMatchObject({
      statusCode: 401,
    });
    const emitted = emittedEvent("auth.login");
    expect(emitted).toBeDefined();
    expect(emitted!.outcome).toBe("failure");
  });

  it("logout emits auth.logout", async () => {
    const req: any = { headers: {} };
    const res = jsonRes();
    await controller.logout(req, res);
    expect(res.statusCode).toBe(200);
    const emitted = emittedEvent("auth.logout");
    expect(emitted).toBeDefined();
    expect(emitted!.outcome).toBe("success");
  });

  it("password reset request emits auth.password-reset-request", async () => {
    await userService.createUser("alice@example.com", "password123");
    const req: any = { body: { email: "alice@example.com" } };
    const res = jsonRes();
    await controller.passwordResetRequest(req, res);
    expect(res.statusCode).toBe(200);
    const emitted = emittedEvent("auth.password-reset-request");
    expect(emitted).toBeDefined();
    expect(emitted!.outcome).toBe("success");
    expect(emitted!.actorEmail).toBe("alice@example.com");
  });

  it("password reset confirm success emits auth.password-reset-confirm", async () => {
    const user = await userService.createUser("alice@example.com", "password123");
    const token = tokenService.issueRefreshToken();
    const tokenHash = await tokenService.hashRefreshToken(token);
    await passwordResetRepo.create(
      user.id,
      tokenHash,
      new Date(Date.now() + 15 * 60 * 1000)
    );
    const req: any = { body: { token, newPassword: "newPassword123" } };
    const res = jsonRes();
    await controller.passwordResetConfirm(req, res);
    expect(res.statusCode).toBe(200);
    const emitted = emittedEvent("auth.password-reset-confirm");
    expect(emitted).toBeDefined();
    expect(emitted!.outcome).toBe("success");
  });

  it("password reset confirm invalid token emits auth.password-reset-confirm with failure outcome", async () => {
    const req: any = { body: { token: "unknown-token", newPassword: "newPassword123" } };
    const res = jsonRes();
    await controller.passwordResetConfirm(req, res);
    expect(res.statusCode).toBe(401);
    const emitted = emittedEvent("auth.password-reset-confirm");
    expect(emitted).toBeDefined();
    expect(emitted!.outcome).toBe("failure");
  });

  it("login invalid MFA code emits auth.login with failure outcome", async () => {
    await userService.createUser("alice@example.com", "password123");
    const user = await userService.findUserByEmail("alice@example.com");
    expect(user).toBeDefined();
    await mfaRepo.create(user!.id, "secret", ["code1"]);
    const req: any = {
      body: { email: "alice@example.com", password: "password123", mfaCode: "000000" },
    };
    const res = jsonRes();
    await controller.login(req, res);
    expect(res.statusCode).toBe(401);
    const emitted = emittedEvent("auth.login");
    expect(emitted).toBeDefined();
    expect(emitted!.outcome).toBe("failure");
    expect(emitted!.actorId).toBe(user!.id);
    expect(emitted!.actorEmail).toBe("alice@example.com");
    expect(emitted!.metadata).toMatchObject({
      reason: "invalid mfa code",
      mfaVerified: false,
    });
  });

  it("emit does not throw and records nothing when JSON.stringify fails", () => {
    const circular: Record<string, unknown> = { self: undefined as unknown as Record<string, unknown> };
    circular.self = circular;
    const bigint = { value: BigInt(123) };
    const events: AuditEvent[] = [];
    const emitter = AuditEmitter.createNull({ events });
    const base: AuditEvent = {
      event: "auth.login",
      actorId: "user-1",
      actorEmail: "alice@example.com",
      action: "login",
      resource: "auth",
      resourceId: "user-1",
      outcome: "success",
      metadata: {},
      timestamp: new Date().toISOString(),
    };
    expect(() => emitter.emit({ ...base, metadata: circular })).not.toThrow();
    expect(() => emitter.emit({ ...base, event: "auth.logout", metadata: bigint })).not.toThrow();
    expect(events).toHaveLength(0);
  });
});
