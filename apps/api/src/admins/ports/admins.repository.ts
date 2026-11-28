export const ADMINS_REPOSITORY = Symbol('ADMINS_REPOSITORY');

export interface AdminRecord {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  createdAt: Date;
  lastLoginAt: Date | null;
}

export interface AdminsRepository {
  count(): Promise<number>;
  list(): Promise<AdminRecord[]>;
  findById(id: string): Promise<AdminRecord | null>;
  findByEmail(email: string): Promise<AdminRecord | null>;
  /** Returns null when the email is taken. */
  create(input: { email: string; name: string; passwordHash: string }): Promise<AdminRecord | null>;
  delete(id: string): Promise<boolean>;
  updatePasswordHash(id: string, passwordHash: string): Promise<void>;
  touchLastLogin(id: string, at: Date): Promise<void>;
}
