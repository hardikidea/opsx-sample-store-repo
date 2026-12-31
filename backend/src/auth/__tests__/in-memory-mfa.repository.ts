import { MfaRecord, MfaRepository } from "../repositories/mfa.repository.js";

export class InMemoryMfaRepository implements MfaRepository {
  private records: Map<string, MfaRecord> = new Map();

  async findByUserId(userId: string): Promise<MfaRecord | null> {
    return this.records.get(userId) ?? null;
  }

  async create(userId: string, secret: string, recoveryCodes: string[]): Promise<void> {
    if (this.records.has(userId)) {
      throw new Error("MFA already enrolled");
    }
    this.records.set(userId, {
      userId,
      secret,
      recoveryCodes,
      enrolled: true,
      verified: false,
      failedCount: 0,
      lockedUntil: null,
    });
  }

  async update(userId: string, updates: Partial<MfaRecord>): Promise<void> {
    const existing = this.records.get(userId);
    if (!existing) {
      throw new Error("MFA not enrolled");
    }
    this.records.set(userId, { ...existing, ...updates });
  }

  async getSecret(userId: string): Promise<string | null> {
    const record = await this.findByUserId(userId);
    return record?.secret ?? null;
  }
}
