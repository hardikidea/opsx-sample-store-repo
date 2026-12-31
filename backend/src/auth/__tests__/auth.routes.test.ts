import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { createServer } from "../../app.js";
import { createServer as createHttpServer } from "http";
import { InMemoryUserRepository } from "./in-memory-user.repository.js";
import { InMemoryRefreshTokenRepository } from "./in-memory-refresh-token.repository.js";
import { InMemoryMfaRepository } from "./in-memory-mfa.repository.js";
import { InMemoryPasswordResetRepository } from "./in-memory-password-reset.repository.js";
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

    userService = new UserService(userRepo);
    tokenService = new TokenService();
    mfaService = new MfaService(mfaRepo);

    // Register test users
    await userService.createUser("alice@example.com", "password123");
    await userService.createUser("bob@example.com", "password123", "admin");

    const app = createServer(
      authRouter(userService, tokenService, mfaService, refreshTokenRepo, passwordResetRepo)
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
  });

  describe("POST /auth/password-reset/confirm", () => {
    it("rejects invalid reset token", async () => {
      const res = await request("POST", "/auth/password-reset/confirm", {
        token: "invalid-token",
        newPassword: "newpassword123",
      });
      expect(res.status).toBe(401);
    });

    it("resets password and old password no longer works", async () => {
      // Login with old password
      const beforeLogin = await request("POST", "/auth/login", {
        email: "alice@example.com",
        password: "password123",
      });
      expect(beforeLogin.status).toBe(200);

      // Reset password via service (simulating confirmed reset flow)
      await userService.updatePassword("alice@example.com", "newpassword123");

      // New password works
      const afterLogin = await request("POST", "/auth/login", {
        email: "alice@example.com",
        password: "newpassword123",
      });
      expect(afterLogin.status).toBe(200);

      // Old password no longer works
      const oldPasswordLogin = await request("POST", "/auth/login", {
        email: "alice@example.com",
        password: "password123",
      });
      expect(oldPasswordLogin.status).toBe(401);
    });
  });

  describe("POST /auth/mfa/enroll", () => {
    it("requires authentication", async () => {
      const res = await request("POST", "/auth/mfa/enroll", {});
      expect(res.status).toBe(401);
    });
  });

  describe("POST /auth/mfa/verify", () => {
    it("requires authentication", async () => {
      const res = await request("POST", "/auth/mfa/verify", { code: "123456" });
      expect(res.status).toBe(401);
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
      expect(res.json.user.role).toBe("user");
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
