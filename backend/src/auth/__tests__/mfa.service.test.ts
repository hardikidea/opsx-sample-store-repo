import { describe, it, expect, beforeEach } from "vitest";
import { MfaService } from "../services/mfa.service.js";
import { InMemoryMfaRepository } from "./in-memory-mfa.repository.js";
import { Clock } from "../../infrastructure/clock.js";

describe("MfaService", () => {
  let repo: InMemoryMfaRepository;
  let service: MfaService;
  let clock: Clock;

  beforeEach(() => {
    repo = new InMemoryMfaRepository();
    clock = Clock.createNull("2024-01-01T00:00:00Z");
    service = MfaService.createNull(repo, clock);
  });

  describe("generateSecret", () => {
    it("returns a base32 secret string", () => {
      const secret = service.generateSecret();
      expect(typeof secret).toBe("string");
      expect(secret.length).toBeGreaterThan(0);
      expect(/^[A-Z2-7]+$/.test(secret)).toBe(true);
    });
  });

  describe("generateTotpUri", () => {
    it("returns an otpauth:// URI with the user's email and secret", () => {
      const uri = service.generateTotpUri("alice@example.com", "JBSWY3DPEHPK3PXP");
      expect(uri).toContain("otpauth://totp/");
      expect(uri).toContain("alice%40example.com");
      expect(uri).toContain("secret=JBSWY3DPEHPK3PXP");
      expect(uri).toContain("issuer=opsx");
    });
  });

  describe("verifyTotp", () => {
    it("returns true for a valid TOTP code", async () => {
      const secret = service.generateSecret();
      expect(await service.verifyTotp(secret, "123456")).toBe(true);
    });

    it("returns false for an invalid TOTP code", async () => {
      const secret = service.generateSecret();
      expect(await service.verifyTotp(secret, "000000")).toBe(false);
    });
  });

  describe("generateRecoveryCodes", () => {
    it("returns 8 unique 8-character alphanumeric codes", () => {
      const codes = service.generateRecoveryCodes();
      expect(codes.length).toBe(8);
      expect(new Set(codes).size).toBe(8);
      codes.forEach((code) => {
        expect(/^[A-Z0-9]{8}$/.test(code)).toBe(true);
      });
    });
  });

  describe("enrollMfa", () => {
    it("stores the MFA secret and returns recovery codes", async () => {
      const result = await service.enrollMfa("user-1");
      expect(result.secret).toBeDefined();
      expect(result.recoveryCodes.length).toBe(8);

      const stored = await repo.findByUserId("user-1");
      expect(stored).toBeDefined();
      expect(stored!.secret).toBe(result.secret);
    });
  });

  describe("verifyMfaCode", () => {
    it("returns true for a valid code and marks MFA as verified", async () => {
      await service.enrollMfa("user-1");
      const secret = (await repo.getSecret("user-1"))!;
      const code = await service.generateTotpCode(secret);
      const result = await service.verifyMfaCode("user-1", code);
      expect(result.success).toBe(true);
    });

    it("returns false for an invalid code", async () => {
      await service.enrollMfa("user-1");
      const result = await service.verifyMfaCode("user-1", "000000");
      expect(result.success).toBe(false);
    });

    it("locks MFA after 5 failed attempts", async () => {
      await service.enrollMfa("user-1");
      for (let i = 0; i < 5; i++) {
        await service.verifyMfaCode("user-1", "000000");
      }
      const result = await service.verifyMfaCode("user-1", "000000");
      expect(result.success).toBe(false);
      expect(result.locked).toBe(true);
    });

    it("throws when no MFA secret is enrolled", async () => {
      await expect(
        service.verifyMfaCode("user-1", "123456")
      ).rejects.toThrow("MFA not enrolled");
    });
  });

  describe("verifyMfaCode lockout expiry", () => {
    it("resets failed count when lockout has expired and allows retry", async () => {
      await service.enrollMfa("user-1");
      await repo.update("user-1", {
        failedCount: 5,
        lockedUntil: new Date("2023-12-31T23:59:59Z"),
      });
      clock.setTime("2024-01-02T00:00:00Z");
      const secret = (await repo.getSecret("user-1"))!;
      const code = await service.generateTotpCode(secret);
      const result = await service.verifyMfaCode("user-1", code);
      expect(result.success).toBe(true);
    });

    it("returns locked: true on the 5th failed attempt", async () => {
      await service.enrollMfa("user-1");
      for (let i = 0; i < 4; i++) {
        await service.verifyMfaCode("user-1", "000000");
      }
      const fifth = await service.verifyMfaCode("user-1", "000000");
      expect(fifth.success).toBe(false);
      expect(fifth.locked).toBe(true);
    });

    it("tracks failedCount exactly: 4 failures not locked, 5th locks", async () => {
      await service.enrollMfa("user-1");
      for (let i = 0; i < 4; i++) {
        const r = await service.verifyMfaCode("user-1", "000000");
        expect(r.success).toBe(false);
        expect(r.locked).toBe(false);
      }
      const record = await repo.findByUserId("user-1");
      expect(record!.failedCount).toBe(4);

      const fifth = await service.verifyMfaCode("user-1", "000000");
      expect(fifth.success).toBe(false);
      expect(fifth.locked).toBe(true);
      const after = await repo.findByUserId("user-1");
      expect(after!.failedCount).toBe(5);
    });

    it("resets failedCount to 1 after lockout expires then one more failure", async () => {
      await service.enrollMfa("user-1");
      await repo.update("user-1", {
        failedCount: 5,
        lockedUntil: new Date("2023-12-31T23:59:59Z"),
      });
      clock.setTime("2024-01-02T00:00:00Z");
      const result = await service.verifyMfaCode("user-1", "000000");
      expect(result.success).toBe(false);
      expect(result.locked).toBe(false);
      const record = await repo.findByUserId("user-1");
      expect(record!.failedCount).toBe(1);
    });

    it("computes lockout duration from the nulled clock, not real time", async () => {
      await service.enrollMfa("user-1");
      for (let i = 0; i < 5; i++) {
        await service.verifyMfaCode("user-1", "000000");
      }
      const record = await repo.findByUserId("user-1");
      expect(record!.lockedUntil).toBeDefined();
      // Clock is pinned to 2024-01-01T00:00:00Z; lockout is 15 minutes.
      expect(record!.lockedUntil!.getTime()).toBe(
        new Date("2024-01-01T00:15:00Z").getTime()
      );
    });
  });

  describe("verifyRecoveryCode", () => {
    it("returns true for a valid recovery code and consumes it", async () => {
      const result = await service.enrollMfa("user-1");
      const code = result.recoveryCodes[0]!;
      const verified = await service.verifyRecoveryCode("user-1", code);
      expect(verified).toBe(true);

      const verifiedAgain = await service.verifyRecoveryCode("user-1", code);
      expect(verifiedAgain).toBe(false);
    });

    it("returns false for an invalid recovery code", async () => {
      await service.enrollMfa("user-1");
      const verified = await service.verifyRecoveryCode("user-1", "INVALID0");
      expect(verified).toBe(false);
    });
  });
});
