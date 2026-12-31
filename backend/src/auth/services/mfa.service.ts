import {
  generateSecret,
  generateURI,
  generate as generateTotp,
  verify as verifyTotp,
} from "otplib";
import { randomBytes } from "crypto";
import { MfaRepository } from "../repositories/mfa.repository.js";

const RECOVERY_CODE_COUNT = 8;
const RECOVERY_CODE_LENGTH = 8;
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 15 * 60 * 1000;

export class MfaService {
  private readonly repo: MfaRepository;
  private readonly issuer = "opsx";

  constructor(repo: MfaRepository) {
    this.repo = repo;
  }

  generateSecret(): string {
    return generateSecret();
  }

  generateTotpUri(email: string, secret: string): string {
    return generateURI({ issuer: this.issuer, label: email, secret });
  }

  async generateTotpCode(secret: string): Promise<string> {
    return generateTotp({ secret });
  }

  async verifyTotp(secret: string, code: string): Promise<boolean> {
    const result = await verifyTotp({ token: code, secret });
    return result.valid;
  }

  generateRecoveryCodes(): string[] {
    const codes: string[] = [];
    const bytes = randomBytes(RECOVERY_CODE_COUNT * RECOVERY_CODE_LENGTH);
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

  async enrollMfa(userId: string): Promise<{ secret: string; recoveryCodes: string[] }> {
    const secret = this.generateSecret();
    const recoveryCodes = this.generateRecoveryCodes();
    await this.repo.create(userId, secret, recoveryCodes);
    return { secret, recoveryCodes };
  }

  async isEnrolled(userId: string): Promise<boolean> {
    const record = await this.repo.findByUserId(userId);
    return record !== null && record.enrolled;
  }

  async isMfaVerified(userId: string): Promise<boolean> {
    const record = await this.repo.findByUserId(userId);
    return record !== null && record.verified;
  }

  async verifyMfaCode(userId: string, code: string): Promise<{ success: boolean; locked?: boolean }> {
    const record = await this.repo.findByUserId(userId);
    if (!record) {
      throw new Error("MFA not enrolled");
    }

    if (record.lockedUntil && new Date() < record.lockedUntil) {
      return { success: false, locked: true };
    }

    // Lockout expired — reset failed count so user can retry
    if (record.lockedUntil && new Date() >= record.lockedUntil) {
      await this.repo.update(userId, { failedCount: 0, lockedUntil: null });
      record.failedCount = 0;
      record.lockedUntil = null;
    }

    const valid = await this.verifyTotp(record.secret, code);

    if (valid) {
      await this.repo.update(userId, { verified: true, failedCount: 0, lockedUntil: null });
      return { success: true };
    }

    const newFailedCount = record.failedCount + 1;
    const locked = newFailedCount >= MAX_FAILED_ATTEMPTS;
    const lockedUntil = locked ? new Date(Date.now() + LOCKOUT_DURATION_MS) : null;
    await this.repo.update(userId, { failedCount: newFailedCount, lockedUntil });
    return { success: false, locked };
  }

  async verifyRecoveryCode(userId: string, code: string): Promise<boolean> {
    const record = await this.repo.findByUserId(userId);
    if (!record) {
      throw new Error("MFA not enrolled");
    }

    const index = record.recoveryCodes.indexOf(code);
    if (index === -1) {
      return false;
    }

    const updatedCodes = [...record.recoveryCodes];
    updatedCodes.splice(index, 1);
    await this.repo.update(userId, { recoveryCodes: updatedCodes });
    return true;
  }
}
