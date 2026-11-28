import { pgTable, text } from 'drizzle-orm/pg-core';
import { emptyLocalized, id, localized, tstz } from './columns';

export const events = pgTable('events', {
  id: id(),
  slug: text().notNull().unique(),
  name: localized().notNull(),
  description: localized().notNull().default(emptyLocalized),
  startsAt: tstz().notNull(),
  endsAt: tstz().notNull(),
  timezone: text().notNull(),
  venueName: text().notNull(),
  venueAddress: text().notNull().default(''),
  defaultLocale: text({ enum: ['en', 'sk'] })
    .notNull()
    .default('en'),
  simulatedNow: tstz(),
  simulatedSetAt: tstz(),
  createdAt: tstz().notNull().defaultNow(),
  updatedAt: tstz()
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export type EventRow = typeof events.$inferSelect;
export type NewEventRow = typeof events.$inferInsert;
