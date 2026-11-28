import type { CategoryIcon } from '@eventloop/shared';
import { integer, pgTable, text } from 'drizzle-orm/pg-core';
import { id, localized, tstz } from './columns';

/** Global taxonomy for the public events directory. */
export const categories = pgTable('categories', {
  id: id(),
  slug: text().notNull().unique(),
  name: localized().notNull(),
  icon: text().$type<CategoryIcon>().notNull().default('sparkles'),
  sortOrder: integer().notNull().default(0),
  createdAt: tstz().notNull().defaultNow(),
});

export type CategoryRow = typeof categories.$inferSelect;
