import { describe, it, expect } from "vitest";
import { TokenService } from "../token.service.js";

describe("TokenService", () => {
  const secret = "test-secret-key-do-not-use-in-production";

  describe("issueAccessToken", () => {
    it("returns a signed JWT string", () => {
      const service = TokenService.createNull(secret);
      const token = service.issueAccessToken({
        sub: "user-1",
        roles: ["user"],
        permissions: [],
      });
      expect(typeof token).toBe("string");
      expect(token.length).toBeGreaterThan(0);
    });

    it("contains the subject and role in the payload", () => {
      const service = TokenService.createNull(secret);
      const token = service.issueAccessToken({
        sub: "user-1",
        roles: ["admin"],
        permissions: [],
      });
      const payload = service.verifyAccessToken(token);
      expect(payload.sub).toBe("user-1");
      expect(payload.roles).toEqual(["admin"]);
    });

    it("throws when the token was signed with a different secret", () => {
      const original = TokenService.createNull("original-secret");
      const token = original.issueAccessToken({
        sub: "user-1",
        roles: ["user"],
        permissions: [],
      });
      const attacker = TokenService.createNull("different-secret");
      expect(() => attacker.verifyAccessToken(token)).toThrow();
    });
  });

  describe("verifyAccessToken", () => {
    it("throws on an expired token", () => {
      const service = TokenService.createNull(secret);
      const token = service.issueAccessToken(
        { sub: "user-1", roles: ["user"], permissions: [] },
        { expiresIn: "-1s" }
      );
      expect(() => service.verifyAccessToken(token)).toThrow();
    });
  });

  describe("issueRefreshToken", () => {
    it("returns an opaque random string", () => {
      const service = TokenService.createNull(secret);
      const token = service.issueRefreshToken();
      expect(typeof token).toBe("string");
      expect(token.length).toBeGreaterThan(32);
    });

    it("returns a different token on each call", () => {
      const service = TokenService.createNull(secret);
      const a = service.issueRefreshToken();
      const b = service.issueRefreshToken();
      expect(a).not.toBe(b);
    });
  });

  describe("hashRefreshToken", () => {
    it("produces a deterministic hash for the same token", async () => {
      const service = TokenService.createNull(secret);
      const token = service.issueRefreshToken();
      const hash1 = await service.hashRefreshToken(token);
      const hash2 = await service.hashRefreshToken(token);
      expect(hash1).toBe(hash2);
    });

    it("produces different hashes for different tokens", async () => {
      const service = TokenService.createNull(secret);
      const hash1 = await service.hashRefreshToken(service.issueRefreshToken());
      const hash2 = await service.hashRefreshToken(service.issueRefreshToken());
      expect(hash1).not.toBe(hash2);
    });
  });

  describe("compareRefreshToken", () => {
    it("returns true for a matching token and hash", async () => {
      const service = TokenService.createNull(secret);
      const token = service.issueRefreshToken();
      const hash = await service.hashRefreshToken(token);
      expect(await service.compareRefreshToken(token, hash)).toBe(true);
    });

    it("returns false for a non-matching token", async () => {
      const service = TokenService.createNull(secret);
      const hash = await service.hashRefreshToken(service.issueRefreshToken());
      expect(await service.compareRefreshToken("wrong-token", hash)).toBe(false);
    });
  });
});
