import { Inject, Injectable } from '@nestjs/common';
import { asc, count, eq } from 'drizzle-orm';
import { DB, type Database, isUniqueViolation } from '../../database';
import { admins } from '../../database/schema';
import type { AdminRecord, AdminsRepository } from '../ports/admins.repository';

@Injectable()
export class DrizzleAdminsRepository implements AdminsRepository {
  constructor(@Inject(DB) private readonly db: Database) {}

  async count(): Promise<number> {
    const [row] = await this.db.select({ n: count() }).from(admins);
    return row?.n ?? 0;
  }

  list(): Promise<AdminRecord[]> {
    return this.db.select().from(admins).orderBy(asc(admins.createdAt));
  }

  async findById(id: string): Promise<AdminRecord | null> {
    const [row] = await this.db.select().from(admins).where(eq(admins.id, id));
    return row ?? null;
  }

  async findByEmail(email: string): Promise<AdminRecord | null> {
    const [row] = await this.db.select().from(admins).where(eq(admins.email, email));
    return row ?? null;
  }

  async create(input: {
    email: string;
    name: string;
    passwordHash: string;
  }): Promise<AdminRecord | null> {
    try {
      const [row] = await this.db.insert(admins).values(input).returning();
      return row!;
    } catch (error) {
      if (isUniqueViolation(error)) return null;
      throw error;
    }
  }

  async delete(id: string): Promise<boolean> {
    const deleted = await this.db
      .delete(admins)
      .where(eq(admins.id, id))
      .returning({ id: admins.id });
    return deleted.length > 0;
  }

  async updatePasswordHash(id: string, passwordHash: string): Promise<void> {
    await this.db.update(admins).set({ passwordHash }).where(eq(admins.id, id));
  }

  async touchLastLogin(id: string, at: Date): Promise<void> {
    await this.db.update(admins).set({ lastLoginAt: at }).where(eq(admins.id, id));
  }
}
