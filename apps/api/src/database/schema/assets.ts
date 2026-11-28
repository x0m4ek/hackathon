import { customType, integer, pgTable, text } from 'drizzle-orm/pg-core';
import { id, tstz } from './columns';

const bytea = customType<{ data: Buffer; driverData: Buffer }>({ dataType: () => 'bytea' });

/** Small binary files (floor plan images) kept in Postgres so the demo needs no object storage. */
export const assets = pgTable('assets', {
  id: id(),
  mime: text().notNull(),
  size: integer().notNull(),
  data: bytea().notNull(),
  createdAt: tstz().notNull().defaultNow(),
});
