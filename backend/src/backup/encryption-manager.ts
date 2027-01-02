import { createCipheriv, createDecipheriv, createHash, randomBytes } from "crypto";
import { SecretProvider } from "../secrets/secret-provider.js";
import { Logger } from "../infrastructure/logger.js";

const log = Logger.create();
const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 16;
const TAG_LENGTH = 16;
const ENCODING = "base64";
const AAD = Buffer.from("opsx-backup", "utf8");

function deriveKey(secretKey: string): Buffer {
  return createHash("sha256").update(secretKey).digest();
}

function packageCiphertext(iv: Buffer, tag: Buffer, ciphertext: Buffer): string {
  return Buffer.concat([iv, tag, ciphertext]).toString(ENCODING);
}

export interface EncryptionManagerOptions {
  encryptShouldThrow?: boolean;
  decryptShouldThrow?: boolean;
}

function parseCiphertext(ciphertext: string): { iv: Buffer; tag: Buffer; body: Buffer } {
  const data = Buffer.from(ciphertext, ENCODING);
  return {
    iv: data.subarray(0, IV_LENGTH),
    tag: data.subarray(IV_LENGTH, IV_LENGTH + TAG_LENGTH),
    body: data.subarray(IV_LENGTH + TAG_LENGTH),
  };
}

export class EncryptionManager {
  private readonly _key: Buffer;

  static createNull(
    secretKey: string,
    options: EncryptionManagerOptions = {},
  ): EncryptionManager {
    return new EncryptionManager(
      secretKey,
      options.encryptShouldThrow ?? false,
      options.decryptShouldThrow ?? false,
    );
  }

  private constructor(
    secretKey: string,
    private readonly _encryptShouldThrow = false,
    private readonly _decryptShouldThrow = false,
  ) {
    this._key = deriveKey(secretKey);
  }

  static async create(): Promise<EncryptionManager> {
    const secretId = process.env.BACKUP_ENCRYPTION_KEY_SECRET_ID;
    if (!secretId) {
      throw new Error("BACKUP_ENCRYPTION_KEY_SECRET_ID is required");
    }
    const provider = SecretProvider.create();
    const secrets = await provider.fetch(secretId);
    const secretKey = secrets.encryptionKey ?? Object.values(secrets)[0] ?? "";
    return new EncryptionManager(secretKey);
  }

  async encrypt(plaintext: string): Promise<string> {
    if (this._encryptShouldThrow) {
      throw new Error("encryption failed");
    }
    const iv = randomBytes(IV_LENGTH);
    const cipher = createCipheriv(ALGORITHM, this._key, iv);
    cipher.setAAD(AAD);
    const ciphertext = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
    const tag = cipher.getAuthTag();
    return packageCiphertext(iv, tag, ciphertext);
  }

  async decrypt(ciphertext: string): Promise<string> {
    if (this._decryptShouldThrow) {
      throw new Error("decryption failed");
    }
    try {
      const { iv, tag, body } = parseCiphertext(ciphertext);
      const decipher = createDecipheriv(ALGORITHM, this._key, iv);
      decipher.setAuthTag(tag);
      decipher.setAAD(AAD);
      const plaintext = Buffer.concat([decipher.update(body), decipher.final()]);
      return plaintext.toString("utf8");
    } catch (error) {
      log.error("decrypt failed", error);
      throw error;
    }
  }
}
