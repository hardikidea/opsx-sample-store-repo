import { UserRecord, UserRepository } from "../repositories/user.repository.js";
import { randomUUID } from "crypto";

export class InMemoryUserRepository implements UserRepository {
  private users: Map<string, UserRecord> = new Map();
  private byEmail: Map<string, string> = new Map();

  async findById(id: string): Promise<UserRecord | null> {
    return this.users.get(id) ?? null;
  }

  async findByEmail(email: string): Promise<UserRecord | null> {
    const id = this.byEmail.get(email.toLowerCase());
    if (!id) {
      return null;
    }
    return this.users.get(id) ?? null;
  }

  async create(email: string, passwordHash: string, role = "user"): Promise<UserRecord> {
    const normalized = email.toLowerCase();
    if (this.byEmail.has(normalized)) {
      throw new Error("email already registered");
    }
    const id = randomUUID();
    const user: UserRecord = { id, email: normalized, passwordHash, role };
    this.users.set(id, user);
    this.byEmail.set(normalized, id);
    return user;
  }

  async updatePassword(email: string, passwordHash: string): Promise<void> {
    const user = await this.findByEmail(email);
    if (!user) {
      throw new Error("user not found");
    }
    const updated: UserRecord = { ...user, passwordHash };
    this.users.set(user.id, updated);
  }
}
