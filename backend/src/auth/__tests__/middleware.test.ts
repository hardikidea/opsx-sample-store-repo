import { describe, it, expect, beforeEach } from "vitest";
import { requireAuth } from "../middleware/requireAuth.js";
import { requireRole } from "../middleware/requireRole.js";
import { requireMfa } from "../middleware/requireMfa.js";
import { TokenService } from "../token.service.js";

const TEST_SECRET = "test-secret-key-do-not-use-in-production";

describe("auth middleware", () => {
  let tokenService: TokenService;
  let validToken: string;

  beforeEach(() => {
    tokenService = TokenService.createNull(TEST_SECRET);
    validToken = tokenService.issueAccessToken({
      sub: "user-1",
      roles: ["user"],
      permissions: [],
    });
  });

  function fakeRes() {
    let statusCode = 200;
    let body: any = null;
    const res = {
      status(code: number) {
        statusCode = code;
        return res;
      },
      json(payload: any) {
        body = payload;
        return res;
      },
      get statusCode() {
        return statusCode;
      },
      get body() {
        return body;
      },
    } as any;
    return res;
  }

  function fakeNext() {
    const next = () => {
      next.called = true;
    };
    next.called = false;
    return next;
  }

  describe("requireAuth", () => {
    it("returns 401 when authorization header is missing", () => {
      const req: any = { headers: {} };
      const res = fakeRes();
      const next = fakeNext();
      requireAuth(tokenService)(req, res, next);
      expect(res.statusCode).toBe(401);
      expect(res.body.error).toBe("missing or invalid authorization header");
      expect(next.called).toBe(false);
    });

    it("returns 401 when authorization header is not Bearer", () => {
      const req: any = { headers: { authorization: "Basic abc" } };
      const res = fakeRes();
      const next = fakeNext();
      requireAuth(tokenService)(req, res, next);
      expect(res.statusCode).toBe(401);
      expect(res.body.error).toBe("missing or invalid authorization header");
      expect(next.called).toBe(false);
    });

    it("returns 401 on an invalid token", () => {
      const req: any = { headers: { authorization: "Bearer invalid-token" } };
      const res = fakeRes();
      const next = fakeNext();
      requireAuth(tokenService)(req, res, next);
      expect(res.statusCode).toBe(401);
      expect(res.body.error).toBe("invalid or expired token");
      expect(next.called).toBe(false);
    });

    it("calls next and populates req.user on a valid token", () => {
      const req: any = {
        headers: { authorization: `Bearer ${validToken}` },
        user: undefined,
      };
      const res = fakeRes();
      const next = fakeNext();
      requireAuth(tokenService)(req, res, next);
      expect(next.called).toBe(true);
      expect(req.user.sub).toBe("user-1");
      expect(req.user.roles).toEqual(["user"]);
    });

    it("does not set mfaVerified when the token lacks it", () => {
      const req: any = {
        headers: { authorization: `Bearer ${validToken}` },
        user: undefined,
      };
      const res = fakeRes();
      const next = fakeNext();
      requireAuth(tokenService)(req, res, next);
      expect(next.called).toBe(true);
      expect(req.user.mfaVerified).toBeUndefined();
    });
  });

  describe("requireRole", () => {
    it("returns 401 when there is no user", () => {
      const req: any = { user: undefined };
      const res = fakeRes();
      const next = fakeNext();
      requireRole(["admin"])(req, res, next);
      expect(res.statusCode).toBe(401);
      expect(res.body.error).toBe("authentication required");
      expect(next.called).toBe(false);
    });

    it("returns 403 when the user role is not allowed", () => {
      const req: any = { user: { sub: "user-1", roles: ["user"], permissions: [] } };
      const res = fakeRes();
      const next = fakeNext();
      requireRole(["admin"])(req, res, next);
      expect(res.statusCode).toBe(403);
      expect(res.body.error).toBe("forbidden");
      expect(next.called).toBe(false);
    });

    it("calls next when the user role is allowed", () => {
      const req: any = { user: { sub: "user-1", roles: ["admin"], permissions: [] } };
      const res = fakeRes();
      const next = fakeNext();
      requireRole(["admin"])(req, res, next);
      expect(next.called).toBe(true);
    });

    it("returns 403 when allowedRoles is empty", () => {
      const req: any = { user: { sub: "user-1", roles: ["admin"], permissions: [] } };
      const res = fakeRes();
      const next = fakeNext();
      requireRole([])(req, res, next);
      expect(res.statusCode).toBe(403);
      expect(res.body.error).toBe("forbidden");
      expect(next.called).toBe(false);
    });
  });

  describe("requireMfa", () => {
    it("returns 401 when there is no user", () => {
      const req: any = { user: undefined };
      const res = fakeRes();
      const next = fakeNext();
      requireMfa()(req, res, next);
      expect(res.statusCode).toBe(401);
      expect(res.body.error).toBe("authentication required");
      expect(next.called).toBe(false);
    });

    it("returns 403 when mfaVerified is undefined", () => {
      const req: any = { user: { sub: "user-1", role: "user" } };
      const res = fakeRes();
      const next = fakeNext();
      requireMfa()(req, res, next);
      expect(res.statusCode).toBe(403);
      expect(res.body.error).toBe("MFA verification required");
      expect(next.called).toBe(false);
    });

    it("returns 403 when mfaVerified is false", () => {
      const req: any = {
        user: { sub: "user-1", role: "user", mfaVerified: false },
      };
      const res = fakeRes();
      const next = fakeNext();
      requireMfa()(req, res, next);
      expect(res.statusCode).toBe(403);
      expect(res.body.error).toBe("MFA verification required");
      expect(next.called).toBe(false);
    });

    it("calls next when mfaVerified is true", () => {
      const req: any = {
        user: { sub: "user-1", role: "user", mfaVerified: true },
      };
      const res = fakeRes();
      const next = fakeNext();
      requireMfa()(req, res, next);
      expect(next.called).toBe(true);
    });
  });
});
