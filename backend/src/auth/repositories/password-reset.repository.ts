export interface PasswordResetRecord {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: Date;
  usedAt: Date | null;
}

export interface PasswordResetRepository {
  create(userId: string, tokenHash: string, expiresAt: Date): Promise<PasswordResetRecord>;
  findByHash(tokenHash: string): Promise<PasswordResetRecord | null>;
  markUsed(tokenHash: string): Promise<void>;
  revokeAllForUser(userId: string): Promise<void>;
}
