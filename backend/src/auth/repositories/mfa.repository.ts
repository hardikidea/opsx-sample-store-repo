export interface MfaRecord {
  userId: string;
  secret: string;
  recoveryCodes: string[];
  enrolled: boolean;
  verified: boolean;
  failedCount: number;
  lockedUntil: Date | null;
}

export interface MfaRepository {
  findByUserId(userId: string): Promise<MfaRecord | null>;
  create(userId: string, secret: string, recoveryCodes: string[]): Promise<void>;
  update(userId: string, updates: Partial<MfaRecord>): Promise<void>;
}
