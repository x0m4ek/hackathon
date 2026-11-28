import type { Category, CreateCategoryInput, UpdateCategoryInput } from '@eventloop/shared';

export const CATEGORIES_REPOSITORY = Symbol('CATEGORIES_REPOSITORY');

export interface CategoriesRepository {
  /** Ordered by sortOrder, then English name. */
  list(): Promise<Category[]>;
  findById(id: string): Promise<Category | null>;
  findBySlug(slug: string): Promise<Category | null>;
  /** Returns null when the slug is already taken. */
  create(input: CreateCategoryInput): Promise<Category | null>;
  /** Returns null when the category does not exist, `slug_taken` on a slug conflict. */
  update(id: string, input: UpdateCategoryInput): Promise<Category | null | 'slug_taken'>;
  delete(id: string): Promise<boolean>;
}
