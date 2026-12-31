import { describe, it, expect, beforeEach } from "vitest";
import { UserService } from "../services/user.service.js";
import { InMemoryUserRepository } from "./in-memory-user.repository.js";

describe("UserService", () => {
  let service: UserService;
  let repo: InMemoryUserRepository;

  beforeEach(() => {
    repo = new InMemoryUserRepository();
    service = new UserService(repo);
  });

  describe("createUser", () => {
    it("creates a user with a hashed password and default role", async () => {
      const user = await service.createUser("alice@example.com", "secret123");

      expect(user.id).toBeDefined();
      expect(user.email).toBe("alice@example.com");
      expect(user.role).toBe("user");
      expect(user.passwordHash).not.toBe("secret123");
      expect(user.passwordHash.length).toBeGreaterThan(0);
    });

    it("rejects duplicate email", async () => {
      await service.createUser("alice@example.com", "secret123");
      await expect(
        service.createUser("alice@example.com", "secret123")
      ).rejects.toThrow("email already registered");
    });
  });

  describe("findUserByEmail", () => {
    it("returns the user when email exists", async () => {
      const created = await service.createUser("alice@example.com", "secret123");
      const found = await service.findUserByEmail("alice@example.com");
      expect(found).toBeDefined();
      expect(found!.id).toBe(created.id);
    });

    it("returns null when email does not exist", async () => {
      const found = await service.findUserByEmail("none@example.com");
      expect(found).toBeNull();
    });
  });

  describe("validatePassword", () => {
    it("returns true for correct password", async () => {
      await service.createUser("alice@example.com", "secret123");
      const valid = await service.validatePassword("alice@example.com", "secret123");
      expect(valid).toBe(true);
    });

    it("returns false for wrong password", async () => {
      await service.createUser("alice@example.com", "secret123");
      const valid = await service.validatePassword("alice@example.com", "wrong");
      expect(valid).toBe(false);
    });

    it("returns false for unknown email", async () => {
      const valid = await service.validatePassword("none@example.com", "secret123");
      expect(valid).toBe(false);
    });
  });

  describe("updatePassword", () => {
    it("updates the password hash for an existing user", async () => {
      await service.createUser("alice@example.com", "secret123");
      await service.updatePassword("alice@example.com", "newsecret456");
      const valid = await service.validatePassword("alice@example.com", "newsecret456");
      expect(valid).toBe(true);
      const invalid = await service.validatePassword("alice@example.com", "secret123");
      expect(invalid).toBe(false);
    });

    it("throws when user does not exist", async () => {
      await expect(
        service.updatePassword("none@example.com", "newsecret456")
      ).rejects.toThrow("user not found");
    });
  });
});
