import { RefreshTokenRecord, RefreshTokenRepository } from "../repositories/refresh-token.repository.js";

export class InMemoryRefreshTokenRepository implements RefreshTokenRepository {
  private tokens: Map<string, RefreshTokenRecord> = new Map();

  async findByHash(tokenHash: string): Promise<RefreshTokenRecord | null> {
    return this.tokens.get(tokenHash) ?? null;
  }

  async create(
    userId: string,
    tokenHash: string,
    familyId: string,
    expiresAt: Date
  ): Promise<RefreshTokenRecord> {
    const record: RefreshTokenRecord = {
      id: crypto.randomUUID(),
      userId,
      tokenHash,
      familyId,
      revokedAt: null,
      usedAt: null,
      expiresAt,
    };
    this.tokens.set(tokenHash, record);
    return record;
  }

  async revoke(tokenHash: string): Promise<void> {
    const record = this.tokens.get(tokenHash);
    if (record) {
      record.revokedAt = new Date();
    }
  }

  async revokeFamily(familyId: string): Promise<void> {
    for (const record of this.tokens.values()) {
      if (record.familyId === familyId && !record.revokedAt) {
        record.revokedAt = new Date();
      }
    }
  }

  async revokeAllForUser(userId: string): Promise<void> {
    for (const record of this.tokens.values()) {
      if (record.userId === userId && !record.revokedAt) {
        record.revokedAt = new Date();
      }
    }
  }

  async markUsed(tokenHash: string): Promise<void> {
    const record = this.tokens.get(tokenHash);
    if (record) {
      record.usedAt = new Date();
    }
  }

  async rotateToken(
    tokenHash: string,
    newTokenHash: string,
    expiresAt: Date
  ): Promise<{ userId: string; familyId: string } | null> {
    const record = this.tokens.get(tokenHash);
    if (!record || record.revokedAt || record.usedAt) {
      if (record) {
        await this.revokeFamily(record.familyId);
      }
      return null;
    }
    if (record.expiresAt < new Date()) {
      return null;
    }

    // Atomic: revoke old, mark used, create new — single synchronous block
    record.revokedAt = new Date();
    record.usedAt = new Date();

    const newRecord: RefreshTokenRecord = {
      id: crypto.randomUUID(),
      userId: record.userId,
      tokenHash: newTokenHash,
      familyId: record.familyId,
      revokedAt: null,
      usedAt: null,
      expiresAt,
    };
    this.tokens.set(newTokenHash, newRecord);

    return { userId: record.userId, familyId: record.familyId };
  }
}
