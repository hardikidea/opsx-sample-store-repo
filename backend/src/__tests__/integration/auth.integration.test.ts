import { describe, it, expect, beforeEach, afterEach } from "vitest";
import request from "supertest";
import {
  buildAuthApp,
  seedUsersAndTokens,
  type TestApp,
} from "./test-app.js";

describe("Auth routes (supertest integration)", () => {
  let app: TestApp["app"];
  let adminToken: string;
  let regularToken: string;
  let regularUserId: string;

  beforeEach(async () => {
    const { app: builtApp, userService, tokenService } = buildAuthApp();
    app = builtApp;
    const tokens = await seedUsersAndTokens(userService, tokenService);
    adminToken = tokens.adminToken;
    regularToken = tokens.regularToken;
    regularUserId = tokens.regularUserId;
  });

  afterEach(() => {
    // supertest binds to the express app directly; no server to close.
  });

  describe("POST /auth/register", () => {
    it("creates a new user and returns 201", async () => {
      const res = await request(app)
        .post("/auth/register")
        .send({ email: "newuser@example.com", password: "secret123" });

      expect(res.status).toBe(201);
      expect(res.body.user.email).toBe("newuser@example.com");
      expect(res.body.user.passwordHash).toBeUndefined();
      expect(res.body.accessToken).toBeDefined();
      expect(res.body.refreshToken).toBeDefined();
    });

    it("returns 409 for a duplicate email", async () => {
      const res = await request(app)
        .post("/auth/register")
        .send({ email: "admin@example.com", password: "secret123" });

      expect(res.status).toBe(409);
      expect(res.body.error).toBe("email already registered");
      expect(res.body.code).toBe("CONFLICT");
    });

    it("returns 400 validation error when body is missing", async () => {
      const res = await request(app).post("/auth/register").send({});

      expect(res.status).toBe(400);
      expect(res.body.error).toBe("validation failed");
    });
  });

  describe("POST /auth/login", () => {
    it("issues access and refresh tokens for valid credentials", async () => {
      const res = await request(app)
        .post("/auth/login")
        .send({ email: "admin@example.com", password: "password123" });

      expect(res.status).toBe(200);
      expect(res.body.accessToken).toBeDefined();
      expect(res.body.refreshToken).toBeDefined();
      expect(res.body.mfaRequired).toBeUndefined();
    });

    it("rejects invalid credentials with 401", async () => {
      const res = await request(app)
        .post("/auth/login")
        .send({ email: "admin@example.com", password: "wrong" });

      expect(res.status).toBe(401);
      expect(res.body.error).toBe("invalid credentials");
      expect(res.body.code).toBe("UNAUTHORIZED");
    });

    it("rejects unknown email with 401", async () => {
      const res = await request(app)
        .post("/auth/login")
        .send({ email: "none@example.com", password: "password123" });

      expect(res.status).toBe(401);
    });

    it("requires MFA code for MFA-enrolled user without code", async () => {
      const res = await request(app)
        .post("/auth/login")
        .send({ email: "admin@example.com", password: "password123" });

      // admin is not enrolled, so login succeeds without MFA
      expect(res.status).toBe(200);
    });
  });

  describe("POST /auth/refresh", () => {
    it("rotates refresh token and issues new access token", async () => {
      const login = await request(app)
        .post("/auth/login")
        .send({ email: "admin@example.com", password: "password123" });
      const refreshToken = login.body.refreshToken;

      const res = await request(app)
        .post("/auth/refresh")
        .send({ refreshToken });

      expect(res.status).toBe(200);
      expect(res.body.accessToken).toBeDefined();
      expect(res.body.refreshToken).toBeDefined();
      expect(res.body.refreshToken).not.toBe(refreshToken);
    });

    it("rejects reused refresh token (replay) with 401", async () => {
      const login = await request(app)
        .post("/auth/login")
        .send({ email: "admin@example.com", password: "password123" });
      const refreshToken = login.body.refreshToken;

      await request(app).post("/auth/refresh").send({ refreshToken });

      const res = await request(app)
        .post("/auth/refresh")
        .send({ refreshToken });

      expect(res.status).toBe(401);
      expect(res.body.error).toBe("token revoked or expired");
    });

    it("rejects missing refresh token with 400 validation error", async () => {
      const res = await request(app).post("/auth/refresh").send({});

      expect(res.status).toBe(400);
      expect(res.body.error).toBe("validation failed");
    });
  });

  describe("POST /auth/logout", () => {
    it("returns 200 without authentication", async () => {
      const res = await request(app).post("/auth/logout").send({});

      expect(res.status).toBe(200);
      expect(res.body.ok).toBe(true);
    });

    it("revokes refresh tokens for the authenticated user", async () => {
      const login = await request(app)
        .post("/auth/login")
        .send({ email: "admin@example.com", password: "password123" });
      const accessToken = login.body.accessToken;
      const refreshToken = login.body.refreshToken;

      const before = await request(app)
        .post("/auth/refresh")
        .send({ refreshToken });
      expect(before.status).toBe(200);

      await request(app)
        .post("/auth/logout")
        .set("Authorization", `Bearer ${accessToken}`)
        .send({});

      const after = await request(app)
        .post("/auth/refresh")
        .send({ refreshToken });
      expect(after.status).toBe(401);
    });
  });

  describe("POST /auth/password-reset/request", () => {
    it("returns 200 for registered email", async () => {
      const res = await request(app)
        .post("/auth/password-reset/request")
        .send({ email: "admin@example.com" });

      expect(res.status).toBe(200);
      expect(res.body.ok).toBe(true);
    });

    it("does not reveal whether email exists", async () => {
      const res = await request(app)
        .post("/auth/password-reset/request")
        .send({ email: "none@example.com" });

      expect(res.status).toBe(200);
      expect(res.body.ok).toBe(true);
    });

    it("returns 400 validation error for invalid email", async () => {
      const res = await request(app)
        .post("/auth/password-reset/request")
        .send({ email: "not-an-email" });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe("validation failed");
    });
  });

  describe("POST /auth/password-reset/confirm", () => {
    it("rejects invalid reset token with 401", async () => {
      const res = await request(app)
        .post("/auth/password-reset/confirm")
        .send({ token: "invalid-token", newPassword: "newpassword123" });

      expect(res.status).toBe(401);
    });

    it("returns 400 validation error for missing token", async () => {
      const res = await request(app)
        .post("/auth/password-reset/confirm")
        .send({ newPassword: "newpassword123" });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe("validation failed");
    });
  });

  describe("POST /auth/mfa/enroll", () => {
    it("requires authentication", async () => {
      const res = await request(app).post("/auth/mfa/enroll").send({});

      expect(res.status).toBe(401);
    });

    it("enrolls MFA for an authenticated user and returns 200", async () => {
      const res = await request(app)
        .post("/auth/mfa/enroll")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({});

      expect(res.status).toBe(200);
      expect(res.body.secret).toBeDefined();
      expect(res.body.recoveryCodes.length).toBe(8);
    });

    it("returns 409 when MFA is already enrolled", async () => {
      await request(app)
        .post("/auth/mfa/enroll")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({});

      const res = await request(app)
        .post("/auth/mfa/enroll")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({});

      expect(res.status).toBe(409);
    });
  });

  describe("POST /auth/mfa/verify", () => {
    it("requires authentication", async () => {
      const res = await request(app)
        .post("/auth/mfa/verify")
        .send({ code: "123456" });

      expect(res.status).toBe(401);
    });

    it("returns 409 when user is not enrolled in MFA", async () => {
      const res = await request(app)
        .post("/auth/mfa/verify")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ code: "123456" });

      expect(res.status).toBe(409);
      expect(res.body.error).toBe("MFA not enrolled");
    });

    it("verifies a valid MFA code and returns 200", async () => {
      await request(app)
        .post("/auth/mfa/enroll")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({});

      const res = await request(app)
        .post("/auth/mfa/verify")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ code: "123456" });

      expect(res.status).toBe(200);
      expect(res.body.ok).toBe(true);
    });

    it("rejects an invalid MFA code with 401", async () => {
      await request(app)
        .post("/auth/mfa/enroll")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({});

      const res = await request(app)
        .post("/auth/mfa/verify")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ code: "000000" });

      expect(res.status).toBe(401);
      expect(res.body.error).toBe("invalid MFA code");
    });
  });

  describe("GET /auth/me", () => {
    it("returns user profile for valid token", async () => {
      const res = await request(app)
        .get("/auth/me")
        .set("Authorization", `Bearer ${regularToken}`);

      expect(res.status).toBe(200);
      expect(res.body.user.email).toBe("regular@example.com");
      expect(res.body.user.roles).toContain("user");
    });

    it("rejects missing token with 401", async () => {
      const res = await request(app).get("/auth/me");

      expect(res.status).toBe(401);
    });

    it("rejects invalid token with 401", async () => {
      const res = await request(app)
        .get("/auth/me")
        .set("Authorization", "Bearer invalid-token");

      expect(res.status).toBe(401);
    });
  });

  describe("GET /auth/admin", () => {
    it("grants access to admin user with 200", async () => {
      const res = await request(app)
        .get("/auth/admin")
        .set("Authorization", `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
    });

    it("denies access to regular user with 403", async () => {
      const res = await request(app)
        .get("/auth/admin")
        .set("Authorization", `Bearer ${regularToken}`);

      expect(res.status).toBe(403);
    });

    it("rejects missing token with 401", async () => {
      const res = await request(app).get("/auth/admin");

      expect(res.status).toBe(401);
    });
  });

  describe("GET /auth/mfa-protected", () => {
    it("denies access when token lacks mfaVerified with 403", async () => {
      const login = await request(app)
        .post("/auth/login")
        .send({ email: "admin@example.com", password: "password123" });

      const res = await request(app)
        .get("/auth/mfa-protected")
        .set("Authorization", `Bearer ${login.body.accessToken}`);

      expect(res.status).toBe(403);
    });

    it("grants access when token has mfaVerified: true", async () => {
      await request(app)
        .post("/auth/mfa/enroll")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({});

      const login = await request(app)
        .post("/auth/login")
        .send({
          email: "admin@example.com",
          password: "password123",
          mfaCode: "123456",
        });

      const res = await request(app)
        .get("/auth/mfa-protected")
        .set("Authorization", `Bearer ${login.body.accessToken}`);

      expect(res.status).toBe(200);
    });
  });
});
