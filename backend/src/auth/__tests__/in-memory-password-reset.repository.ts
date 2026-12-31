import { PasswordResetRecord, PasswordResetRepository } from "../repositories/password-reset.repository.js";
import { randomUUID } from "crypto";

export class InMemoryPasswordResetRepository implements PasswordResetRepository {
  private tokens: Map<string, PasswordResetRecord> = new Map();

  async create(
    userId: string,
    tokenHash: string,
    expiresAt: Date
  ): Promise<PasswordResetRecord> {
    const record: PasswordResetRecord = {
      id: randomUUID(),
      userId,
      tokenHash,
      expiresAt,
      usedAt: null,
    };
    this.tokens.set(tokenHash, record);
    return record;
  }

  async findByHash(tokenHash: string): Promise<PasswordResetRecord | null> {
    return this.tokens.get(tokenHash) ?? null;
  }

  async markUsed(tokenHash: string): Promise<void> {
    const record = this.tokens.get(tokenHash);
    if (record) {
      record.usedAt = new Date();
    }
  }

  async revokeAllForUser(userId: string): Promise<void> {
    for (const record of this.tokens.values()) {
      if (record.userId === userId && !record.usedAt) {
        record.usedAt = new Date();
      }
    }
  }
}
