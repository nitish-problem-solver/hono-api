import { compare, hash } from "bcryptjs";
import type { PasswordService } from "../../domain/PasswordService.js";

export class BcryptPasswordService implements PasswordService {
  private readonly SALT_ROUNDS = 10;

  async hash(password: string): Promise<string> {
    return hash(password, this.SALT_ROUNDS);
  }

  async compare(password: string, hash: string): Promise<boolean> {
    return compare(password, hash);
  }
}
