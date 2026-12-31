import { hash, verify } from "argon2";
import { UserRepository, UserRecord } from "../repositories/user.repository.js";

export interface UserServiceInterface {
  createUser(email: string, plainPassword: string, role?: string): Promise<UserRecord>;
  findUserById(id: string): Promise<UserRecord | null>;
  findUserByEmail(email: string): Promise<UserRecord | null>;
  validatePassword(email: string, plainPassword: string): Promise<boolean>;
  updatePassword(email: string, newPassword: string): Promise<void>;
}

export class UserService implements UserServiceInterface {
  private readonly repo: UserRepository;

  constructor(repo: UserRepository) {
    this.repo = repo;
  }

  async createUser(email: string, plainPassword: string, role = "user"): Promise<UserRecord> {
    const passwordHash = await hash(plainPassword);
    return this.repo.create(email, passwordHash, role);
  }

  async findUserByEmail(email: string): Promise<UserRecord | null> {
    return this.repo.findByEmail(email);
  }

  async findUserById(id: string): Promise<UserRecord | null> {
    return this.repo.findById(id);
  }

  async validatePassword(email: string, plainPassword: string): Promise<boolean> {
    const user = await this.repo.findByEmail(email);
    if (!user) {
      return false;
    }
    return verify(user.passwordHash, plainPassword);
  }

  async updatePassword(email: string, newPassword: string): Promise<void> {
    const user = await this.repo.findByEmail(email);
    if (!user) {
      throw new Error("user not found");
    }
    const passwordHash = await hash(newPassword);
    await this.repo.updatePassword(email, passwordHash);
  }
}
