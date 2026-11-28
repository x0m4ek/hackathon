import { pgTable, text } from 'drizzle-orm/pg-core';
import { id, tstz } from './columns';

export const admins = pgTable('admins', {
  id: id(),
  email: text().notNull().unique(),
  name: text().notNull(),
  passwordHash: text().notNull(),
  createdAt: tstz().notNull().defaultNow(),
  lastLoginAt: tstz(),
});

export type AdminRow = typeof admins.$inferSelect;
