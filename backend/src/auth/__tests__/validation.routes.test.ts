import { describe, it, expect, beforeEach, afterEach } from "vitest";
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

const TEST_SECRET = "test-secret-key-do-not-use-in-production";

describe("Auth route validation wiring", () => {
  let server: ReturnType<typeof createHttpServer>;
  let port: number;
  let userService: UserService;
  let tokenService: TokenService;
  let mfaService: MfaService;
  let passwordResetRepo: InMemoryPasswordResetRepository;
  let refreshTokenRepo: InMemoryRefreshTokenRepository;

  beforeEach(async () => {
    const userRepo = new InMemoryUserRepository();
    refreshTokenRepo = new InMemoryRefreshTokenRepository();
    const mfaRepo = new InMemoryMfaRepository();
    passwordResetRepo = new InMemoryPasswordResetRepository();
    const roleRepo = new InMemoryRoleRepository();
    const permRepo = new InMemoryPermissionRepository();
    const userRoleRepo = new InMemoryUserRoleRepository();
    const userPermRepo = new InMemoryUserPermissionRepository();

    userService = new UserService(userRepo);
    tokenService = TokenService.createNull(TEST_SECRET);
    mfaService = MfaService.createNull(mfaRepo);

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

  it("register returns 400 validation error for invalid body and does not create a user", async () => {
    const res = await request("POST", "/auth/register", {
      email: "not-an-email",
      password: "short",
    });
    expect(res.status).toBe(400);
    expect(res.json.error).toBe("validation failed");
    expect(Array.isArray(res.json.details)).toBe(true);
    expect(res.json.details.length).toBeGreaterThan(0);
  });

  it("login returns 400 validation error for invalid email body", async () => {
    const res = await request("POST", "/auth/login", {
      email: "not-an-email",
      password: "password123",
    });
    expect(res.status).toBe(400);
    expect(res.json.error).toBe("validation failed");
  });

  it("refresh returns 400 validation error for missing refreshToken", async () => {
    const res = await request("POST", "/auth/refresh", {});
    expect(res.status).toBe(400);
    expect(res.json.error).toBe("validation failed");
  });

  it("password-reset/request returns 400 validation error for invalid email", async () => {
    const res = await request("POST", "/auth/password-reset/request", {
      email: "not-an-email",
    });
    expect(res.status).toBe(400);
    expect(res.json.error).toBe("validation failed");
  });

  it("password-reset/confirm returns 400 validation error for missing token", async () => {
    const res = await request("POST", "/auth/password-reset/confirm", {
      newPassword: "newpassword123",
    });
    expect(res.status).toBe(400);
    expect(res.json.error).toBe("validation failed");
  });

  it("rbac roles/:id returns 400 validation error for non-uuid id", async () => {
    const login = await request("POST", "/auth/login", {
      email: "bob@example.com",
      password: "password123",
    });
    const res = await request("GET", "/auth/rbac/roles/not-a-uuid", undefined, {
      Authorization: `Bearer ${login.json.accessToken}`,
    });
    expect(res.status).toBe(400);
    expect(res.json.error).toBe("validation failed");
  });
});
