import type { Category, CreateCategoryInput, UpdateCategoryInput } from '@eventloop/shared';
import { Inject, Injectable } from '@nestjs/common';
import {
  CategoryNotFoundError,
  CategorySlugTakenError,
  UnknownCategoryError,
} from '../errors/category.errors';
import { CATEGORIES_REPOSITORY, type CategoriesRepository } from '../ports/categories.repository';

@Injectable()
export class CategoriesService {
  constructor(@Inject(CATEGORIES_REPOSITORY) private readonly categories: CategoriesRepository) {}

  list(): Promise<Category[]> {
    return this.categories.list();
  }

  async create(input: CreateCategoryInput): Promise<Category> {
    const category = await this.categories.create(input);
    if (!category) throw new CategorySlugTakenError(input.slug);
    return category;
  }

  async update(id: string, input: UpdateCategoryInput): Promise<Category> {
    const result = await this.categories.update(id, input);
    if (result === 'slug_taken') throw new CategorySlugTakenError(input.slug ?? '');
    if (!result) throw new CategoryNotFoundError();
    return result;
  }

  async delete(id: string): Promise<void> {
    if (!(await this.categories.delete(id))) throw new CategoryNotFoundError();
  }

  /** Guards an event's `categoryId`; throws `UNKNOWN_CATEGORY` (400) for an id that does not exist. */
  async assertExists(id: string | null | undefined): Promise<void> {
    if (id && !(await this.categories.findById(id))) throw new UnknownCategoryError(id);
  }

  /** Config files reference categories by slug; null stays null. */
  async idForSlug(slug: string | null): Promise<string | null> {
    if (!slug) return null;
    const category = await this.categories.findBySlug(slug);
    if (!category) throw new UnknownCategoryError(slug);
    return category.id;
  }
}
