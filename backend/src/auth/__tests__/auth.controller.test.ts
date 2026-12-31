import { describe, it, expect, beforeEach, vi } from "vitest";
import { AuthController } from "../controllers/auth.controller.js";
import { TokenService } from "../token.service.js";

vi.stubEnv("JWT_SECRET", "test-secret-key-do-not-use-in-production");

class FailingUserService {
  async createUser() {
    throw new Error("db error");
  }
  async findUserByEmail() {
    return null;
  }
  async validatePassword() {
    return false;
  }
  async findUserById() {
    return null;
  }
  async updatePassword() {}
}

class FailingTokenService {
  issueAccessToken() {
    return "token";
  }
  verifyAccessToken() {
    return { sub: "user-1", role: "user" };
  }
  async issueRefreshToken() {
    return "refresh";
  }
  async hashRefreshToken() {
    return "hash";
  }
  async compareRefreshToken() {
    return true;
  }
}

class FailingMfaService {
  async isEnrolled() {
    return false;
  }
  async verifyMfaCode() {
    return { success: true };
  }
}

class FailingRefreshRepo {
  async create() {}
  async rotateToken() {
    return { userId: "user-1", familyId: "fam" };
  }
}

class FailingPasswordResetRepo {
  async create() {}
  async findByHash() {
    return null;
  }
  async markUsed() {}
  async revokeAllForUser() {}
}

class UserMissingService {
  async createUser() {
    throw new Error("db error");
  }
  async findUserByEmail() {
    return null;
  }
  async validatePassword() {
    return true;
  }
  async findUserById() {
    return null;
  }
  async updatePassword() {}
}

class NullRefreshRepo {
  async create() {}
  async rotateToken() {
    return null;
  }
}

class UserNotFoundService {
  async createUser() {
    throw new Error("db error");
  }
  async findUserByEmail() {
    return { id: "user-1", email: "a@b.com", passwordHash: "x", role: "user" };
  }
  async validatePassword() {
    return true;
  }
  async findUserById() {
    return null;
  }
  async updatePassword() {}
}

class ValidRotateRepo {
  async create() {}
  async rotateToken() {
    return { userId: "user-1", familyId: "fam" };
  }
}

class ThrowingTokenService {
  issueAccessToken() {
    return "token";
  }
  verifyAccessToken() {
    throw new Error("invalid token");
  }
  async issueRefreshToken() {
    return "refresh";
  }
  async hashRefreshToken() {
    return "hash";
  }
  async compareRefreshToken() {
    return true;
  }
}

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

describe("AuthController unit (error paths)", () => {
  let controller: AuthController;

  beforeEach(() => {
    controller = new AuthController(
      new FailingUserService() as any,
      new FailingTokenService() as any,
      new FailingMfaService() as any,
      new FailingRefreshRepo() as any,
      new FailingPasswordResetRepo() as any
    );
  });

  it("register returns 500 on service failure", async () => {
    const req: any = { body: { email: "a@b.com", password: "p" } };
    const res = jsonRes();
    await controller.register(req, res);
    expect(res.statusCode).toBe(500);
  });
});

describe("AuthController unit (login user-missing)", () => {
  it("login returns 401 when password valid but user missing", async () => {
    const controller = new AuthController(
      new UserMissingService() as any,
      new FailingTokenService() as any,
      new FailingMfaService() as any,
      new FailingRefreshRepo() as any,
      new FailingPasswordResetRepo() as any
    );
    const req: any = { body: { email: "a@b.com", password: "p" } };
    const res = jsonRes();
    await controller.login(req, res);
    expect(res.statusCode).toBe(401);
  });
});

describe("AuthController unit (refresh)", () => {
  it("refresh returns 401 when rotation returns null", async () => {
    const controller = new AuthController(
      new FailingUserService() as any,
      new FailingTokenService() as any,
      new FailingMfaService() as any,
      new NullRefreshRepo() as any,
      new FailingPasswordResetRepo() as any
    );
    const req: any = { body: { refreshToken: "x" } };
    const res = jsonRes();
    await controller.refresh(req, res);
    expect(res.statusCode).toBe(401);
  });
});

describe("AuthController unit (logout)", () => {
  it("logout returns 200 when token verification throws", async () => {
    const controller = new AuthController(
      new FailingUserService() as any,
      new ThrowingTokenService() as any,
      new FailingMfaService() as any,
      new FailingRefreshRepo() as any,
      new FailingPasswordResetRepo() as any
    );
    const req: any = { headers: { authorization: "Bearer bad" } };
    const res = jsonRes();
    await controller.logout(req, res);
    expect(res.statusCode).toBe(200);
  });
});

describe("AuthController unit (refresh user-missing)", () => {
  it("refresh returns 401 when rotated token user not found", async () => {
    const controller = new AuthController(
      new UserNotFoundService() as any,
      new FailingTokenService() as any,
      new FailingMfaService() as any,
      new ValidRotateRepo() as any,
      new FailingPasswordResetRepo() as any
    );
    const req: any = { body: { refreshToken: "x" } };
    const res = jsonRes();
    await controller.refresh(req, res);
    expect(res.statusCode).toBe(401);
  });
});

describe("AuthController unit (me)", () => {
  it("me returns 401 when no user on request", async () => {
    const controller = new AuthController(
      new FailingUserService() as any,
      new FailingTokenService() as any,
      new FailingMfaService() as any,
      new FailingRefreshRepo() as any,
      new FailingPasswordResetRepo() as any
    );
    const req: any = { user: undefined, headers: {} };
    const res = jsonRes();
    await controller.me(req, res);
    expect(res.statusCode).toBe(401);
  });
});
