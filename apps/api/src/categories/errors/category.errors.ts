import { DomainError, NotFoundError } from '../../errors';

export class CategoryNotFoundError extends NotFoundError {
  constructor() {
    super('CATEGORY_NOT_FOUND', 'Category not found');
  }
}

export class CategorySlugTakenError extends DomainError {
  constructor(slug: string) {
    super('CATEGORY_SLUG_TAKEN', `A category with slug "${slug}" already exists`, 409);
  }
}

/** An event points at a category that does not exist (by id from the API, by slug from a config file). */
export class UnknownCategoryError extends DomainError {
  constructor(ref: string) {
    super('UNKNOWN_CATEGORY', `Unknown category "${ref}"`, 400);
  }
}
