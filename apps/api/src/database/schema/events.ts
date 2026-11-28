import { sql } from 'drizzle-orm';
import { boolean, pgTable, text, uuid } from 'drizzle-orm/pg-core';
import { categories } from './categories';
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
  coverUrl: text(),
  logoUrl: text(),
  categoryId: uuid().references(() => categories.id, { onDelete: 'set null' }),
  published: boolean().notNull().default(true),
  /** Secret in the entrance QR (`/e/<slug>?checkin=<code>`); rotatable by admins. */
  checkinCode: text()
    .notNull()
    .default(sql`substr(md5(random()::text || clock_timestamp()::text), 1, 16)`),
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
