import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { createServer } from "../../app.js";
import { createServer as createHttpServer } from "http";
import { InMemoryUserRepository } from "./in-memory-user.repository.js";
import { InMemoryRefreshTokenRepository } from "./in-memory-refresh-token.repository.js";
import { InMemoryMfaRepository } from "./in-memory-mfa.repository.js";
import { InMemoryPasswordResetRepository } from "./in-memory-password-reset.repository.js";
import { InMemoryRoleRepository } from "./in-memory-role.repository.js";
import { InMemoryPermissionRepository } from "./in-memory-permission.repository.js";
import { InMemoryUserRoleRepository } from "./in-memory-user-role.repository.js";
import { InMemoryUserPermissionRepository } from "./in-memory-user-permission.repository.js";
import { UserService } from "../services/user.service.js";
import { TokenService } from "../token.service.js";
import { MfaService } from "../services/mfa.service.js";
import { authRouter } from "../routes.js";

vi.stubEnv("JWT_SECRET", "test-secret-key-do-not-use-in-production");

describe("Auth routes", () => {
  let server: ReturnType<typeof createHttpServer>;
  let port: number;
  let userService: UserService;
  let tokenService: TokenService;
  let mfaService: MfaService;
  let passwordResetRepo: InMemoryPasswordResetRepository;

  beforeEach(async () => {
    vi.stubEnv("JWT_SECRET", "test-secret-key-do-not-use-in-production");
    const userRepo = new InMemoryUserRepository();
    const refreshTokenRepo = new InMemoryRefreshTokenRepository();
    const mfaRepo = new InMemoryMfaRepository();
    passwordResetRepo = new InMemoryPasswordResetRepository();
    const roleRepo = new InMemoryRoleRepository();
    const permRepo = new InMemoryPermissionRepository();
    const userRoleRepo = new InMemoryUserRoleRepository();
    const userPermRepo = new InMemoryUserPermissionRepository();

    userService = new UserService(userRepo);
    tokenService = new TokenService();
    mfaService = new MfaService(mfaRepo);

    // Register test users
    await userService.createUser("alice@example.com", "password123");
    await userService.createUser("bob@example.com", "password123", "admin");

    const app = createServer(
      authRouter(
        userService,
        tokenService,
        mfaService,
        refreshTokenRepo,
        passwordResetRepo,
        roleRepo,
        permRepo,
        userRoleRepo,
        userPermRepo
      )
    );
    server = createHttpServer(app);
    await new Promise<void>((resolve) => server.listen(0, resolve));
    const address = server.address();
    port = typeof address === "object" && address ? address.port : 0;
  });

  afterEach(() => {
    if (server) {
      server.close();
    }
    vi.unstubAllEnvs();
  });

  async function request(
    method: string,
    path: string,
    body?: unknown,
    headers?: Record<string, string>
  ) {
    const res = await fetch(`http://localhost:${port}${path}`, {
      method,
      headers: { ...(body ? { "Content-Type": "application/json" } : {}), ...headers },
      body: body ? JSON.stringify(body) : undefined,
    });
    return { status: res.status, json: (await res.json()) as any };
  }

  describe("POST /auth/register", () => {
    it("creates a new user", async () => {
      const res = await request("POST", "/auth/register", {
        email: "newuser@example.com",
        password: "secret123",
      });
      expect(res.status).toBe(201);
      expect(res.json.user.email).toBe("newuser@example.com");
      expect(res.json.user.passwordHash).toBeUndefined();
    });

    it("rejects duplicate email", async () => {
      const res = await request("POST", "/auth/register", {
        email: "alice@example.com",
        password: "secret123",
      });
      expect(res.status).toBe(409);
      expect(res.json.error).toBe("email already registered");
    });
  });

  describe("POST /auth/login", () => {
    it("issues access and refresh tokens for valid credentials", async () => {
      const res = await request("POST", "/auth/login", {
        email: "alice@example.com",
        password: "password123",
      });
      expect(res.status).toBe(200);
      expect(res.json.accessToken).toBeDefined();
      expect(res.json.refreshToken).toBeDefined();
      expect(res.json.mfaRequired).toBeUndefined();

      const alice = await userService.findUserByEmail("alice@example.com");
      const payload = tokenService.verifyAccessToken(res.json.accessToken);
      expect(payload.sub).toBe(alice!.id);
      expect(payload.roles).toEqual(["user"]);
      expect(payload.mfaVerified).toBeUndefined();
    });

    it("rejects invalid credentials", async () => {
      const res = await request("POST", "/auth/login", {
        email: "alice@example.com",
        password: "wrong",
      });
      expect(res.status).toBe(401);
      expect(res.json.error).toBe("invalid credentials");
      expect(res.json.accessToken).toBeUndefined();
    });

    it("rejects unknown email", async () => {
      const res = await request("POST", "/auth/login", {
        email: "none@example.com",
        password: "password123",
      });
      expect(res.status).toBe(401);
    });

    it("issues tokens with mfaVerified when MFA code is valid", async () => {
      const alice = await userService.findUserByEmail("alice@example.com");
      const result = await mfaService.enrollMfa(alice!.id);
      const code = await mfaService.generateTotpCode(result.secret);

      const res = await request("POST", "/auth/login", {
        email: "alice@example.com",
        password: "password123",
        mfaCode: code,
      });
      expect(res.status).toBe(200);
      expect(res.json.accessToken).toBeDefined();
      expect(res.json.refreshToken).toBeDefined();
      expect(res.json.mfaRequired).toBeUndefined();

      const payload = tokenService.verifyAccessToken(res.json.accessToken);
      expect(payload.sub).toBe(alice!.id);
      expect(payload.roles).toEqual(["user"]);
      expect(payload.mfaVerified).toBe(true);
    });

    it("requires MFA code for MFA-enforced user", async () => {
      const alice = await userService.findUserByEmail("alice@example.com");
      await mfaService.enrollMfa(alice!.id);
      const res = await request("POST", "/auth/login", {
        email: "alice@example.com",
        password: "password123",
      });
      expect(res.status).toBe(200);
      expect(res.json.mfaRequired).toBe(true);
      expect(res.json.accessToken).toBeUndefined();
    });

    it("rejects login with an invalid MFA code", async () => {
      const alice = await userService.findUserByEmail("alice@example.com");
      await mfaService.enrollMfa(alice!.id);
      const res = await request("POST", "/auth/login", {
        email: "alice@example.com",
        password: "password123",
        mfaCode: "000000",
      });
      expect(res.status).toBe(401);
      expect(res.json.error).toBe("invalid or expired MFA code");
      expect(res.json.accessToken).toBeUndefined();
    });
  });

  describe("POST /auth/refresh", () => {
    it("rotates refresh token and issues new access token", async () => {
      const login = await request("POST", "/auth/login", {
        email: "alice@example.com",
        password: "password123",
      });
      const refreshToken = login.json.refreshToken;

      const res = await request("POST", "/auth/refresh", { refreshToken });
      expect(res.status).toBe(200);
      expect(res.json.accessToken).toBeDefined();
      expect(res.json.refreshToken).toBeDefined();
      expect(res.json.refreshToken).not.toBe(refreshToken);
    });

    it("rejects reused refresh token (replay)", async () => {
      const login = await request("POST", "/auth/login", {
        email: "alice@example.com",
        password: "password123",
      });
      const refreshToken = login.json.refreshToken;

      // First refresh succeeds
      await request("POST", "/auth/refresh", { refreshToken });

      // Second refresh with same token (replay) is rejected
      const res = await request("POST", "/auth/refresh", { refreshToken });
      expect(res.status).toBe(401);
      expect(res.json.error).toBe("token revoked or expired");
    });

    it("rejects missing refresh token", async () => {
      const res = await request("POST", "/auth/refresh", {});
      expect(res.status).toBe(401);
    });

    it("rejects an expired refresh token", async () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date("2024-01-01T00:00:00Z"));
      try {
        const login = await request("POST", "/auth/login", {
          email: "alice@example.com",
          password: "password123",
        });
        const refreshToken = login.json.refreshToken;
        // Advance past the 1-day refresh TTL
        vi.setSystemTime(new Date("2024-01-02T01:00:00Z"));
        const res = await request("POST", "/auth/refresh", { refreshToken });
        expect(res.status).toBe(401);
        expect(res.json.error).toBe("token revoked or expired");
      } finally {
        vi.useRealTimers();
      }
    });

    it("preserves mfaVerified on refresh for MFA-verified users", async () => {
      const alice = await userService.findUserByEmail("alice@example.com");
      const result = await mfaService.enrollMfa(alice!.id);
      const code = await mfaService.generateTotpCode(result.secret);

      // Login with MFA → token carries mfaVerified
      const login = await request("POST", "/auth/login", {
        email: "alice@example.com",
        password: "password123",
        mfaCode: code,
      });
      expect(login.status).toBe(200);
      const payload = tokenService.verifyAccessToken(login.json.accessToken);
      expect(payload.mfaVerified).toBe(true);

      // Refresh → new access token still carries mfaVerified
      const refreshToken = login.json.refreshToken;
      const res = await request("POST", "/auth/refresh", { refreshToken });
      expect(res.status).toBe(200);
      const refreshedPayload = tokenService.verifyAccessToken(res.json.accessToken);
      expect(refreshedPayload.mfaVerified).toBe(true);
    });
  });

  describe("POST /auth/logout", () => {
    it("revokes all refresh tokens for the authenticated user", async () => {
      const login = await request("POST", "/auth/login", {
        email: "alice@example.com",
        password: "password123",
      });
      const accessToken = login.json.accessToken;
      const refreshToken = login.json.refreshToken;

      // Refresh works before logout
      const before = await request("POST", "/auth/refresh", { refreshToken });
      expect(before.status).toBe(200);

      // Logout
      await request("POST", "/auth/logout", undefined, {
        Authorization: `Bearer ${accessToken}`,
      });

      // Refresh token no longer works after logout
      const after = await request("POST", "/auth/refresh", { refreshToken });
      expect(after.status).toBe(401);
    });

    it("returns 200 without authentication", async () => {
      const res = await request("POST", "/auth/logout");
      expect(res.status).toBe(200);
    });

    it("returns 200 with an invalid token (idempotent logout)", async () => {
      const res = await request("POST", "/auth/logout", undefined, {
        Authorization: "Bearer invalid-token",
      });
      expect(res.status).toBe(200);
    });
  });

  describe("POST /auth/password-reset/request", () => {
    it("returns 200 for registered email", async () => {
      const res = await request("POST", "/auth/password-reset/request", {
        email: "alice@example.com",
      });
      expect(res.status).toBe(200);
      expect(res.json.ok).toBe(true);
    });

    it("does not reveal whether email exists", async () => {
      const res = await request("POST", "/auth/password-reset/request", {
        email: "none@example.com",
      });
      expect(res.status).toBe(200);
      expect(res.json.ok).toBe(true);
    });

    it("revokes existing sessions at request time", async () => {
      const login = await request("POST", "/auth/login", {
        email: "alice@example.com",
        password: "password123",
      });
      const refreshToken = login.json.refreshToken;

      // Refresh works before password-reset request
      const before = await request("POST", "/auth/refresh", { refreshToken });
      expect(before.status).toBe(200);

      // Request password reset
      const res = await request("POST", "/auth/password-reset/request", {
        email: "alice@example.com",
      });
      expect(res.status).toBe(200);

      // Refresh token no longer works after request
      const after = await request("POST", "/auth/refresh", { refreshToken });
      expect(after.status).toBe(401);
    });
  });

  describe("POST /auth/password-reset/confirm", () => {
    it("rejects invalid reset token", async () => {
      const res = await request("POST", "/auth/password-reset/confirm", {
        token: "invalid-token",
        newPassword: "newpassword123",
      });
      expect(res.status).toBe(401);
    });

    it("resets password via confirm endpoint with valid token", async () => {
      const alice = await userService.findUserByEmail("alice@example.com");
      const plainToken = "reset-token-123";
      const tokenHash = await tokenService.hashRefreshToken(plainToken);
      await passwordResetRepo.create(alice!.id, tokenHash, new Date(Date.now() + 15 * 60 * 1000));

      const res = await request("POST", "/auth/password-reset/confirm", {
        token: plainToken,
        newPassword: "newpassword123",
      });
      expect(res.status).toBe(200);
      expect(res.json.ok).toBe(true);

      // Old password no longer works
      const login = await request("POST", "/auth/login", {
        email: "alice@example.com",
        password: "password123",
      });
      expect(login.status).toBe(401);
    });

    it("rejects expired reset token", async () => {
      const alice = await userService.findUserByEmail("alice@example.com");
      const plainToken = "expired-token";
      const tokenHash = await tokenService.hashRefreshToken(plainToken);
      await passwordResetRepo.create(alice!.id, tokenHash, new Date(Date.now() - 1000));

      const res = await request("POST", "/auth/password-reset/confirm", {
        token: plainToken,
        newPassword: "newpassword123",
      });
      expect(res.status).toBe(401);
    });

    it("returns 401 when user deleted between reset request and confirm", async () => {
      const plainToken = "deleted-user-token";
      const tokenHash = await tokenService.hashRefreshToken(plainToken);
      // Create reset token for a non-existent user (simulating deletion)
      await passwordResetRepo.create("deleted-user", tokenHash, new Date(Date.now() + 15 * 60 * 1000));

      const res = await request("POST", "/auth/password-reset/confirm", {
        token: plainToken,
        newPassword: "newpassword123",
      });
      expect(res.status).toBe(401);
    });

    it("rejects confirm with missing token", async () => {
      const res = await request("POST", "/auth/password-reset/confirm", {
        newPassword: "newpassword123",
      });
      expect(res.status).toBe(401);
    });
  });

  describe("POST /auth/register", () => {
    it("creates a new user", async () => {
      const res = await request("POST", "/auth/register", {
        email: "newuser@example.com",
        password: "secret123",
      });
      expect(res.status).toBe(201);
      expect(res.json.user.email).toBe("newuser@example.com");
      expect(res.json.user.passwordHash).toBeUndefined();
    });

    it("rejects duplicate email", async () => {
      const res = await request("POST", "/auth/register", {
        email: "alice@example.com",
        password: "secret123",
      });
      expect(res.status).toBe(409);
      expect(res.json.error).toBe("email already registered");
    });

    it("returns 500 when registration input is missing", async () => {
      const res = await request("POST", "/auth/register", {});
      expect(res.status).toBe(500);
    });
  });

  describe("POST /auth/mfa/enroll", () => {
    it("requires authentication", async () => {
      const res = await request("POST", "/auth/mfa/enroll", {});
      expect(res.status).toBe(401);
    });

    it("rejects re-enrollment when MFA already enrolled", async () => {
      const alice = await userService.findUserByEmail("alice@example.com");
      const result = await mfaService.enrollMfa(alice!.id);
      const code = await mfaService.generateTotpCode(result.secret);
      const login = await request("POST", "/auth/login", {
        email: "alice@example.com",
        password: "password123",
        mfaCode: code,
      });
      const res = await request("POST", "/auth/mfa/enroll", undefined, {
        Authorization: `Bearer ${login.json.accessToken}`,
      });
      expect(res.status).toBe(409);
    });

    it("enrolls MFA for an authenticated user", async () => {
      const login = await request("POST", "/auth/login", {
        email: "alice@example.com",
        password: "password123",
      });
      const res = await request("POST", "/auth/mfa/enroll", undefined, {
        Authorization: `Bearer ${login.json.accessToken}`,
      });
      expect(res.status).toBe(200);
      expect(res.json.secret).toBeDefined();
      expect(res.json.recoveryCodes.length).toBe(8);
    });
  });

  describe("POST /auth/mfa/verify", () => {
    it("verifies a valid MFA code and returns ok", async () => {
      const alice = await userService.findUserByEmail("alice@example.com");
      const result = await mfaService.enrollMfa(alice!.id);
      const code = await mfaService.generateTotpCode(result.secret);

      const login = await request("POST", "/auth/login", {
        email: "alice@example.com",
        password: "password123",
        mfaCode: code,
      });
      expect(login.status).toBe(200);

      const res = await request("POST", "/auth/mfa/verify", { code }, {
        Authorization: `Bearer ${login.json.accessToken}`,
      });
      expect(res.status).toBe(200);
      expect(res.json.ok).toBe(true);
    });

    it("rejects an invalid MFA code", async () => {
      const alice = await userService.findUserByEmail("alice@example.com");
      const result = await mfaService.enrollMfa(alice!.id);
      const validCode = await mfaService.generateTotpCode(result.secret);

      // Establish an authenticated session with a valid MFA code
      const login = await request("POST", "/auth/login", {
        email: "alice@example.com",
        password: "password123",
        mfaCode: validCode,
      });
      expect(login.status).toBe(200);

      // Verify with an invalid code
      const res = await request("POST", "/auth/mfa/verify", { code: "000000" }, {
        Authorization: `Bearer ${login.json.accessToken}`,
      });
      expect(res.status).toBe(401);
      expect(res.json.error).toBe("invalid MFA code");
    });
  });

  describe("POST /auth/mfa/enroll", () => {
    it("requires authentication", async () => {
      const res = await request("POST", "/auth/mfa/enroll", {});
      expect(res.status).toBe(401);
    });

    it("rejects re-enrollment when MFA already enrolled", async () => {
      const alice = await userService.findUserByEmail("alice@example.com");
      const result = await mfaService.enrollMfa(alice!.id);
      const code = await mfaService.generateTotpCode(result.secret);
      const login = await request("POST", "/auth/login", {
        email: "alice@example.com",
        password: "password123",
        mfaCode: code,
      });
      const res = await request("POST", "/auth/mfa/enroll", undefined, {
        Authorization: `Bearer ${login.json.accessToken}`,
      });
      expect(res.status).toBe(409);
    });
  });

  describe("POST /auth/mfa/verify", () => {
    it("requires authentication", async () => {
      const res = await request("POST", "/auth/mfa/verify", { code: "123456" });
      expect(res.status).toBe(401);
    });

    it("returns 409 when user is not enrolled in MFA", async () => {
      const login = await request("POST", "/auth/login", {
        email: "alice@example.com",
        password: "password123",
      });
      const res = await request("POST", "/auth/mfa/verify", { code: "123456" }, {
        Authorization: `Bearer ${login.json.accessToken}`,
      });
      expect(res.status).toBe(409);
      expect(res.json.error).toBe("MFA not enrolled");
    });
  });

  describe("GET /auth/me", () => {
    it("returns user profile for valid token", async () => {
      const login = await request("POST", "/auth/login", {
        email: "alice@example.com",
        password: "password123",
      });
      const res = await request("GET", "/auth/me", undefined, {
        Authorization: `Bearer ${login.json.accessToken}`,
      });
      expect(res.status).toBe(200);
      expect(res.json.user.email).toBe("alice@example.com");
      expect(res.json.user.roles).toContain("user");
    });

    it("rejects missing token", async () => {
      const res = await request("GET", "/auth/me");
      expect(res.status).toBe(401);
    });

    it("rejects invalid token", async () => {
      const res = await request("GET", "/auth/me", undefined, {
        Authorization: "Bearer invalid-token",
      });
      expect(res.status).toBe(401);
    });

    it("rejects token for a non-existent user", async () => {
      const token = tokenService.issueAccessToken({ sub: "deleted-user", roles: ["user"], permissions: [] });
      const res = await request("GET", "/auth/me", undefined, {
        Authorization: `Bearer ${token}`,
      });
      expect(res.status).toBe(401);
    });
  });

  describe("GET /auth/admin", () => {
    it("grants access to admin user", async () => {
      const login = await request("POST", "/auth/login", {
        email: "bob@example.com",
        password: "password123",
      });
      const res = await request("GET", "/auth/admin", undefined, {
        Authorization: `Bearer ${login.json.accessToken}`,
      });
      expect(res.status).toBe(200);
    });

    it("denies access to non-admin user", async () => {
      const login = await request("POST", "/auth/login", {
        email: "alice@example.com",
        password: "password123",
      });
      const res = await request("GET", "/auth/admin", undefined, {
        Authorization: `Bearer ${login.json.accessToken}`,
      });
      expect(res.status).toBe(403);
    });
  });

  describe("GET /auth/mfa-protected", () => {
    it("denies access when token lacks mfaVerified", async () => {
      const login = await request("POST", "/auth/login", {
        email: "alice@example.com",
        password: "password123",
      });
      const res = await request("GET", "/auth/mfa-protected", undefined, {
        Authorization: `Bearer ${login.json.accessToken}`,
      });
      expect(res.status).toBe(403);
    });

    it("grants access when token has mfaVerified: true", async () => {
      const alice = await userService.findUserByEmail("alice@example.com");
      const result = await mfaService.enrollMfa(alice!.id);
      const code = await mfaService.generateTotpCode(result.secret);

      const login = await request("POST", "/auth/login", {
        email: "alice@example.com",
        password: "password123",
        mfaCode: code,
      });
      expect(login.status).toBe(200);
      expect(login.json.mfaRequired).toBeUndefined();

      const res = await request("GET", "/auth/mfa-protected", undefined, {
        Authorization: `Bearer ${login.json.accessToken}`,
      });
      expect(res.status).toBe(200);
    });
  });
});
