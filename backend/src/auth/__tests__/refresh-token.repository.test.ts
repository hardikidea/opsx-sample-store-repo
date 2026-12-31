import { describe, it, expect, beforeEach } from "vitest";
import { InMemoryRefreshTokenRepository } from "./in-memory-refresh-token.repository.js";

describe("InMemoryRefreshTokenRepository", () => {
  let repo: InMemoryRefreshTokenRepository;

  beforeEach(() => {
    repo = new InMemoryRefreshTokenRepository();
  });

  describe("create and findByHash", () => {
    it("stores and retrieves a refresh token by hash", async () => {
      const expiresAt = new Date("2025-12-31T23:59:59Z");
      const record = await repo.create("user-1", "hash-abc", "family-1", expiresAt);

      expect(record.id).toBeDefined();
      expect(record.userId).toBe("user-1");
      expect(record.tokenHash).toBe("hash-abc");
      expect(record.familyId).toBe("family-1");
      expect(record.revokedAt).toBeNull();
      expect(record.usedAt).toBeNull();
      expect(record.expiresAt).toEqual(expiresAt);

      const found = await repo.findByHash("hash-abc");
      expect(found).toBeDefined();
      expect(found!.id).toBe(record.id);
    });

    it("returns null for unknown hash", async () => {
      const found = await repo.findByHash("unknown-hash");
      expect(found).toBeNull();
    });
  });

  describe("revoke", () => {
    it("revokes a token by hash", async () => {
      await repo.create("user-1", "hash-abc", "family-1", new Date("2025-12-31"));
      await repo.revoke("hash-abc");

      const record = await repo.findByHash("hash-abc");
      expect(record!.revokedAt).not.toBeNull();
    });

    it("does nothing for unknown hash", async () => {
      await expect(repo.revoke("unknown")).resolves.toBeUndefined();
    });
  });

  describe("revokeFamily", () => {
    it("revokes all tokens in a family", async () => {
      await repo.create("user-1", "hash-1", "family-1", new Date("2025-12-31"));
      await repo.create("user-1", "hash-2", "family-1", new Date("2025-12-31"));
      await repo.create("user-1", "hash-3", "family-2", new Date("2025-12-31"));

      await repo.revokeFamily("family-1");

      expect((await repo.findByHash("hash-1"))!.revokedAt).not.toBeNull();
      expect((await repo.findByHash("hash-2"))!.revokedAt).not.toBeNull();
      expect((await repo.findByHash("hash-3"))!.revokedAt).toBeNull();
    });
  });

  describe("revokeAllForUser", () => {
    it("revokes all tokens for a user", async () => {
      await repo.create("user-1", "hash-1", "family-1", new Date("2025-12-31"));
      await repo.create("user-1", "hash-2", "family-2", new Date("2025-12-31"));
      await repo.create("user-2", "hash-3", "family-3", new Date("2025-12-31"));

      await repo.revokeAllForUser("user-1");

      expect((await repo.findByHash("hash-1"))!.revokedAt).not.toBeNull();
      expect((await repo.findByHash("hash-2"))!.revokedAt).not.toBeNull();
      expect((await repo.findByHash("hash-3"))!.revokedAt).toBeNull();
    });
  });

  describe("markUsed", () => {
    it("marks a token as used", async () => {
      await repo.create("user-1", "hash-abc", "family-1", new Date("2025-12-31"));
      await repo.markUsed("hash-abc");

      const record = await repo.findByHash("hash-abc");
      expect(record!.usedAt).not.toBeNull();
    });
  });
});
