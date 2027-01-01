import {
  generateSecret,
  generateURI,
  generate as generateTotp,
  verify as verifyTotp,
} from "otplib";
import { randomBytes } from "crypto";
import { Clock } from "../../infrastructure/clock.js";
import { MfaRepository } from "../repositories/mfa.repository.js";

const RECOVERY_CODE_COUNT = 8;
const RECOVERY_CODE_LENGTH = 8;
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 15 * 60 * 1000;

export interface Otplib {
  generateSecret(): string;
  generateURI(options: {
    issuer: string;
    label: string;
    secret: string;
  }): string;
  generate(options: { secret: string }): string;
  verify(options: {
    token: string;
    secret: string;
  }): Promise<{ valid: boolean }>;
}

export interface RandomBytes {
  (bytes: number): Buffer;
}

export class MfaService {
  static create(repo: MfaRepository) {
    return new MfaService(
      repo,
      { generateSecret, generateURI, generate: generateTotp, verify: verifyTotp },
      randomBytes,
      Clock.create()
    );
  }

  static createNull(repo: MfaRepository, clock?: Clock) {
    return new MfaService(
      repo,
      new StubbedOtplib(),
      StubbedRandomBytes,
      clock ?? Clock.createNull()
    );
  }

  private readonly _repo: MfaRepository;
  private readonly _issuer = "opsx";
  private readonly _otplib: Otplib;
  private readonly _randomBytes: RandomBytes;
  private readonly _clock: Clock;

  constructor(
    repo: MfaRepository,
    otplib: Otplib,
    randomBytes: RandomBytes,
    clock: Clock
  ) {
    this._repo = repo;
    this._otplib = otplib;
    this._randomBytes = randomBytes;
    this._clock = clock;
  }

  generateSecret(): string {
    return this._otplib.generateSecret();
  }

  generateTotpUri(email: string, secret: string): string {
    return this._otplib.generateURI({
      issuer: this._issuer,
      label: email,
      secret,
    });
  }

  async generateTotpCode(secret: string): Promise<string> {
    return this._otplib.generate({ secret });
  }

  async verifyTotp(secret: string, code: string): Promise<boolean> {
    const result = await this._otplib.verify({ token: code, secret });
    return result.valid;
  }

  generateRecoveryCodes(): string[] {
    const codes: string[] = [];
    const bytes = this._randomBytes(
      RECOVERY_CODE_COUNT * RECOVERY_CODE_LENGTH
    );
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    const charCount = chars.length;

    for (let i = 0; i < RECOVERY_CODE_COUNT; i++) {
      let code = "";
      for (let j = 0; j < RECOVERY_CODE_LENGTH; j++) {
        code += chars[(bytes[i * RECOVERY_CODE_LENGTH + j] ?? 0) % charCount];
      }
      codes.push(code);
    }
    return codes;
  }

  async enrollMfa(userId: string): Promise<{
    secret: string;
    recoveryCodes: string[];
  }> {
    const secret = this.generateSecret();
    const recoveryCodes = this.generateRecoveryCodes();
    await this._repo.create(userId, secret, recoveryCodes);
    return { secret, recoveryCodes };
  }

  async isEnrolled(userId: string): Promise<boolean> {
    const record = await this._repo.findByUserId(userId);
    return record !== null && record.enrolled;
  }

  async isMfaVerified(userId: string): Promise<boolean> {
    const record = await this._repo.findByUserId(userId);
    return record !== null && record.verified;
  }

  async verifyMfaCode(userId: string, code: string): Promise<{
    success: boolean;
    locked?: boolean;
  }> {
    const record = await this._repo.findByUserId(userId);
    if (!record) {
      throw new Error("MFA not enrolled");
    }

    const now = new Date(this._clock.now());
    if (record.lockedUntil && now < record.lockedUntil) {
      return { success: false, locked: true };
    }

    if (record.lockedUntil && now >= record.lockedUntil) {
      await this._repo.update(userId, { failedCount: 0, lockedUntil: null });
      record.failedCount = 0;
      record.lockedUntil = null;
    }

    const valid = await this.verifyTotp(record.secret, code);

    if (valid) {
      await this._repo.update(userId, {
        verified: true,
        failedCount: 0,
        lockedUntil: null,
      });
      return { success: true };
    }

    const newFailedCount = record.failedCount + 1;
    const locked = newFailedCount >= MAX_FAILED_ATTEMPTS;
    const lockedUntil = locked
      ? new Date(new Date(this._clock.now()).getTime() + LOCKOUT_DURATION_MS)
      : null;
    await this._repo.update(userId, {
      failedCount: newFailedCount,
      lockedUntil,
    });
    return { success: false, locked };
  }

  async verifyRecoveryCode(userId: string, code: string): Promise<boolean> {
    const record = await this._repo.findByUserId(userId);
    if (!record) {
      throw new Error("MFA not enrolled");
    }

    const index = record.recoveryCodes.indexOf(code);
    if (index === -1) {
      return false;
    }

    const updatedCodes = [...record.recoveryCodes];
    updatedCodes.splice(index, 1);
    await this._repo.update(userId, { recoveryCodes: updatedCodes });
    return true;
  }
}

// Embedded stubs - live in production code alongside the wrapper
class StubbedOtplib implements Otplib {
  generateSecret(): string {
    return "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  }

  generateURI(options: {
    issuer: string;
    label: string;
    secret: string;
  }): string {
    return `otpauth://totp/${options.issuer}:${encodeURIComponent(
      options.label
    )}?secret=${options.secret}&issuer=${options.issuer}`;
  }

  generate(_options: { secret: string }): string {
    return "123456";
  }

  async verify(options: {
    token: string;
    secret: string;
  }): Promise<{ valid: boolean }> {
    return { valid: options.token === "123456" };
  }
}

let _mfaByteCounter = 0;

function StubbedRandomBytes(bytes: number): Buffer {
  const buf = Buffer.alloc(bytes);
  for (let i = 0; i < bytes; i++) {
    buf[i] = _mfaByteCounter++ % 256;
  }
  return buf;
}
