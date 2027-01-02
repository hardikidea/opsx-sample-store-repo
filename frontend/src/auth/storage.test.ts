import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { TokenStorage } from "./storage";

describe("TokenStorage", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  describe("create()", () => {
    it("persists access and refresh tokens in localStorage under stable keys", () => {
      const storage = TokenStorage.create();
      storage.setAccessToken("access-token-1");
      storage.setRefreshToken("refresh-token-1");

      expect(storage.getAccessToken()).toBe("access-token-1");
      expect(storage.getRefreshToken()).toBe("refresh-token-1");
      expect(localStorage.getItem("opsx_access_token")).toBe("access-token-1");
      expect(localStorage.getItem("opsx_refresh_token")).toBe("refresh-token-1");
    });

    it("clear() removes both tokens", () => {
      const storage = TokenStorage.create();
      storage.setAccessToken("access-token-1");
      storage.setRefreshToken("refresh-token-1");
      storage.clear();

      expect(storage.getAccessToken()).toBeNull();
      expect(storage.getRefreshToken()).toBeNull();
      expect(localStorage.getItem("opsx_access_token")).toBeNull();
      expect(localStorage.getItem("opsx_refresh_token")).toBeNull();
    });
  });

  describe("createNull()", () => {
    it("stores tokens in memory without touching real localStorage", () => {
      const storage = TokenStorage.createNull();
      storage.setAccessToken("access-token-1");
      storage.setRefreshToken("refresh-token-1");

      expect(storage.getAccessToken()).toBe("access-token-1");
      expect(storage.getRefreshToken()).toBe("refresh-token-1");
      expect(localStorage.getItem("opsx_access_token")).toBeNull();
      expect(localStorage.getItem("opsx_refresh_token")).toBeNull();

      storage.clear();
      expect(storage.getAccessToken()).toBeNull();
      expect(storage.getRefreshToken()).toBeNull();
    });

    it("overwriting an access token keeps only the latest value", () => {
      const storage = TokenStorage.createNull();
      storage.setAccessToken("first");
      storage.setAccessToken("second");

      expect(storage.getAccessToken()).toBe("second");
      expect(localStorage.getItem("opsx_access_token")).toBeNull();
    });

    it("getting a never-set token returns null", () => {
      const storage = TokenStorage.createNull();
      expect(storage.getAccessToken()).toBeNull();
      expect(storage.getRefreshToken()).toBeNull();
    });

    it("clear() on already-empty storage does not throw", () => {
      const storage = TokenStorage.createNull();
      expect(() => storage.clear()).not.toThrow();
      expect(storage.getAccessToken()).toBeNull();
    });
  });
});
