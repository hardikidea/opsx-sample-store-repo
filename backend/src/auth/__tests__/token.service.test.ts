import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { TokenService } from "../token.service.js";

describe("TokenService", () => {
  let service: TokenService;

  beforeEach(() => {
    vi.stubEnv("JWT_SECRET", "test-secret-key-do-not-use-in-production");
    service = new TokenService();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  describe("issueAccessToken", () => {
    it("returns a signed JWT string", () => {
      const token = service.issueAccessToken({ sub: "user-1", roles: ["user"], permissions: [] });
      expect(typeof token).toBe("string");
      expect(token.length).toBeGreaterThan(0);
    });

    it("contains the subject and role in the payload", () => {
      const token = service.issueAccessToken({ sub: "user-1", roles: ["admin"], permissions: [] });
      const payload = service.verifyAccessToken(token);
      expect(payload.sub).toBe("user-1");
      expect(payload.roles).toEqual(["admin"]);
    });

    it("throws when the secret is missing", () => {
      vi.unstubAllEnvs();
      expect(() => new TokenService()).toThrow("JWT_SECRET is required");
    });
  });

  describe("verifyAccessToken", () => {
    it("throws on an expired token", () => {
      const expiredService = new TokenService();
      const token = expiredService.issueAccessToken(
        { sub: "user-1", roles: ["user"], permissions: [] },
        { expiresIn: "-1s" }
      );
      expect(() => expiredService.verifyAccessToken(token)).toThrow();
    });

    it("throws on a token signed with a different secret", () => {
      vi.stubEnv("JWT_SECRET", "original-secret");
      const original = new TokenService();
      const token = original.issueAccessToken({ sub: "user-1", roles: ["user"], permissions: [] });

      vi.stubEnv("JWT_SECRET", "different-secret");
      const attacker = new TokenService();
      expect(() => attacker.verifyAccessToken(token)).toThrow();
    });
  });

  describe("issueRefreshToken", () => {
    it("returns an opaque random string", () => {
      const token = service.issueRefreshToken();
      expect(typeof token).toBe("string");
      expect(token.length).toBeGreaterThan(32);
    });

    it("returns a different token on each call", () => {
      const a = service.issueRefreshToken();
      const b = service.issueRefreshToken();
      expect(a).not.toBe(b);
    });
  });

  describe("hashRefreshToken", () => {
    it("produces a deterministic hash for the same token", async () => {
      const token = service.issueRefreshToken();
      const hash1 = await service.hashRefreshToken(token);
      const hash2 = await service.hashRefreshToken(token);
      expect(hash1).toBe(hash2);
    });

    it("produces different hashes for different tokens", async () => {
      const hash1 = await service.hashRefreshToken(service.issueRefreshToken());
      const hash2 = await service.hashRefreshToken(service.issueRefreshToken());
      expect(hash1).not.toBe(hash2);
    });
  });

  describe("compareRefreshToken", () => {
    it("returns true for a matching token and hash", async () => {
      const token = service.issueRefreshToken();
      const hash = await service.hashRefreshToken(token);
      expect(await service.compareRefreshToken(token, hash)).toBe(true);
    });

    it("returns false for a non-matching token", async () => {
      const hash = await service.hashRefreshToken(service.issueRefreshToken());
      expect(await service.compareRefreshToken("wrong-token", hash)).toBe(false);
    });
  });
});
