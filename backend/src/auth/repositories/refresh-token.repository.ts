export interface RefreshTokenRecord {
  id: string;
  userId: string;
  tokenHash: string;
  familyId: string;
  revokedAt: Date | null;
  usedAt: Date | null;
  expiresAt: Date;
}

export interface RefreshTokenRepository {
  findByHash(tokenHash: string): Promise<RefreshTokenRecord | null>;
  create(
    userId: string,
    tokenHash: string,
    familyId: string,
    expiresAt: Date
  ): Promise<RefreshTokenRecord>;
  revoke(tokenHash: string): Promise<void>;
  revokeFamily(familyId: string): Promise<void>;
  revokeAllForUser(userId: string): Promise<void>;
  markUsed(tokenHash: string): Promise<void>;
  rotateToken(
    tokenHash: string,
    newTokenHash: string,
    expiresAt: Date
  ): Promise<{ userId: string; familyId: string } | null>;
}
