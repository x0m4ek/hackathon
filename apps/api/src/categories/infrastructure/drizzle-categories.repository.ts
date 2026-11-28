import type { Category, CreateCategoryInput, UpdateCategoryInput } from '@eventloop/shared';
import { Inject, Injectable } from '@nestjs/common';
import { asc, eq, sql } from 'drizzle-orm';
import { DB, type Database, isUniqueViolation, toCategory } from '../../database';
import { categories } from '../../database/schema';
import type { CategoriesRepository } from '../ports/categories.repository';

@Injectable()
export class DrizzleCategoriesRepository implements CategoriesRepository {
  constructor(@Inject(DB) private readonly db: Database) {}

  async list(): Promise<Category[]> {
    const rows = await this.db
      .select()
      .from(categories)
      .orderBy(asc(categories.sortOrder), asc(sql`${categories.name}->>'en'`));
    return rows.map(toCategory);
  }

  async findById(id: string): Promise<Category | null> {
    const [row] = await this.db.select().from(categories).where(eq(categories.id, id));
    return row ? toCategory(row) : null;
  }

  async findBySlug(slug: string): Promise<Category | null> {
    const [row] = await this.db.select().from(categories).where(eq(categories.slug, slug));
    return row ? toCategory(row) : null;
  }

  async create(input: CreateCategoryInput): Promise<Category | null> {
    try {
      const [row] = await this.db.insert(categories).values(input).returning();
      return toCategory(row!);
    } catch (error) {
      if (isUniqueViolation(error)) return null;
      throw error;
    }
  }

  async update(id: string, input: UpdateCategoryInput): Promise<Category | null | 'slug_taken'> {
    try {
      const [row] = await this.db
        .update(categories)
        .set(input)
        .where(eq(categories.id, id))
        .returning();
      return row ? toCategory(row) : null;
    } catch (error) {
      if (isUniqueViolation(error)) return 'slug_taken';
      throw error;
    }
  }

  async delete(id: string): Promise<boolean> {
    const deleted = await this.db
      .delete(categories)
      .where(eq(categories.id, id))
      .returning({ id: categories.id });
    return deleted.length > 0;
  }
}
