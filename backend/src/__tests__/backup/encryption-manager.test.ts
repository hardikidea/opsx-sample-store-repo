import { describe, it, expect } from "vitest";
import { EncryptionManager } from "../../backup/encryption-manager.js";

describe("EncryptionManager", () => {
  const secretKey = "0123456789abcdef0123456789abcdef";

  it("encrypts then decrypts back to the original plaintext", async () => {
    const manager = EncryptionManager.createNull(secretKey);

    const ciphertext = await manager.encrypt("sensitive backup data");
    const plaintext = await manager.decrypt(ciphertext);

    expect(plaintext).toBe("sensitive backup data");
  });

  it("produces different ciphertext for the same plaintext (random IV)", async () => {
    const manager = EncryptionManager.createNull(secretKey);

    const first = await manager.encrypt("same plaintext");
    const second = await manager.encrypt("same plaintext");

    expect(first).not.toBe(second);
    expect(await manager.decrypt(first)).toBe("same plaintext");
    expect(await manager.decrypt(second)).toBe("same plaintext");
  });

  it("decrypting a tampered ciphertext throws", async () => {
    const manager = EncryptionManager.createNull(secretKey);

    const ciphertext = await manager.encrypt("tamper me");
    const damaged = ciphertext.slice(0, -1) + (ciphertext.slice(-1) === "A" ? "B" : "A");

    await expect(manager.decrypt(damaged)).rejects.toThrow();
  });

  it("decrypting with a different key throws", async () => {
    const manager = EncryptionManager.createNull(secretKey);
    const other = EncryptionManager.createNull("different-key-0123456789abcdef");

    const ciphertext = await manager.encrypt("key-bound data");

    await expect(other.decrypt(ciphertext)).rejects.toThrow();
  });

  it("encrypts and decrypts an empty string", async () => {
    const manager = EncryptionManager.createNull(secretKey);

    const ciphertext = await manager.encrypt("");
    expect(await manager.decrypt(ciphertext)).toBe("");
  });

  it("create throws when BACKUP_ENCRYPTION_KEY_SECRET_ID is not set", async () => {
    delete process.env.BACKUP_ENCRYPTION_KEY_SECRET_ID;
    await expect(EncryptionManager.create()).rejects.toThrow(
      "BACKUP_ENCRYPTION_KEY_SECRET_ID is required",
    );
  });

  it("encrypt throws when configured to fail", async () => {
    const manager = EncryptionManager.createNull(secretKey, {
      encryptShouldThrow: true,
    });
    await expect(manager.encrypt("boom")).rejects.toThrow("encryption failed");
  });

  it("decrypt throws when configured to fail", async () => {
    const manager = EncryptionManager.createNull(secretKey, {
      decryptShouldThrow: true,
    });
    const ciphertext = await EncryptionManager.createNull(secretKey).encrypt("data");
    await expect(manager.decrypt(ciphertext)).rejects.toThrow("decryption failed");
  });
});
