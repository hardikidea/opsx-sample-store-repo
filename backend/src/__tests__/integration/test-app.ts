import { createServer } from "../../app.js";
import { authRouter } from "../../auth/routes.js";
import { InMemoryUserRepository } from "../../auth/__tests__/in-memory-user.repository.js";
import { InMemoryRefreshTokenRepository } from "../../auth/__tests__/in-memory-refresh-token.repository.js";
import { InMemoryMfaRepository } from "../../auth/__tests__/in-memory-mfa.repository.js";
import { InMemoryPasswordResetRepository } from "../../auth/__tests__/in-memory-password-reset.repository.js";
import { InMemoryRoleRepository } from "../../auth/__tests__/in-memory-role.repository.js";
import { InMemoryPermissionRepository } from "../../auth/__tests__/in-memory-permission.repository.js";
import { InMemoryUserRoleRepository } from "../../auth/__tests__/in-memory-user-role.repository.js";
import { InMemoryUserPermissionRepository } from "../../auth/__tests__/in-memory-user-permission.repository.js";
import { UserService } from "../../auth/services/user.service.js";
import { TokenService } from "../../auth/token.service.js";
import { MfaService } from "../../auth/services/mfa.service.js";

const TEST_SECRET = "test-secret-key-do-not-use-in-production";

export interface TestApp {
  app: ReturnType<typeof createServer>;
  userService: UserService;
  tokenService: TokenService;
  mfaService: MfaService;
}

/**
 * Builds an express app wired with the real auth router and in-memory
 * repositories (Nullables pattern: embedded production-code stubs, no vi.mock).
 * Each caller owns its own repositories, so tests never share state.
 */
export function buildAuthApp(): TestApp {
  const userRepo = new InMemoryUserRepository();
  const refreshTokenRepo = new InMemoryRefreshTokenRepository();
  const mfaRepo = new InMemoryMfaRepository();
  const passwordResetRepo = new InMemoryPasswordResetRepository();
  const roleRepo = new InMemoryRoleRepository();
  const permRepo = new InMemoryPermissionRepository();
  const userRoleRepo = new InMemoryUserRoleRepository();
  const userPermRepo = new InMemoryUserPermissionRepository();

  const userService = new UserService(userRepo);
  const tokenService = TokenService.createNull(TEST_SECRET);
  const mfaService = MfaService.createNull(mfaRepo);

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

  return { app, userService, tokenService, mfaService };
}

/**
 * Seeds an admin and a regular user, then issues bearer tokens for both.
 * Returns tokens plus the seeded user ids so tests can assert against them.
 */
export async function seedUsersAndTokens(
  userService: UserService,
  tokenService: TokenService
): Promise<{
  adminUserId: string;
  regularUserId: string;
  adminToken: string;
  regularToken: string;
}> {
  const adminUser = await userService.createUser(
    "admin@example.com",
    "password123",
    "admin"
  );
  const regularUser = await userService.createUser(
    "regular@example.com",
    "password123",
    "user"
  );

  const adminToken = tokenService.issueAccessToken({
    sub: adminUser.id,
    roles: ["admin"],
    permissions: ["*:*"],
  });
  const regularToken = tokenService.issueAccessToken({
    sub: regularUser.id,
    roles: ["user"],
    permissions: [],
  });

  return {
    adminUserId: adminUser.id,
    regularUserId: regularUser.id,
    adminToken,
    regularToken,
  };
}
