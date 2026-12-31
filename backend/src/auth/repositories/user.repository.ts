export interface UserRecord {
  id: string;
  email: string;
  passwordHash: string;
  role: string;
}

export interface UserRepository {
  findById(id: string): Promise<UserRecord | null>;
  findByEmail(email: string): Promise<UserRecord | null>;
  create(email: string, passwordHash: string, role?: string): Promise<UserRecord>;
  updatePassword(email: string, passwordHash: string): Promise<void>;
}
