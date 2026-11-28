import { boolean, pgTable, primaryKey, text, uuid } from 'drizzle-orm/pg-core';
import { id, tstz } from './columns';
import { events } from './events';

/** Public site accounts (attendees); separate from `admins`. */
export const users = pgTable('users', {
  id: id(),
  email: text().notNull().unique(),
  passwordHash: text(),
  googleSub: text().unique(),
  firstName: text().notNull(),
  lastName: text().notNull().default(''),
  country: text(),
  photoUrl: text(),
  /** Language of the emails we send them. */
  locale: text({ enum: ['en', 'sk'] })
    .notNull()
    .default('en'),
  remindersEnabled: boolean().notNull().default(true),
  marketingOptIn: boolean().notNull().default(false),
  createdAt: tstz().notNull().defaultNow(),
});

export const favorites = pgTable(
  'favorites',
  {
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    eventId: uuid()
      .notNull()
      .references(() => events.id, { onDelete: 'cascade' }),
    createdAt: tstz().notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.eventId] })],
);

export const eventAttendance = pgTable(
  'event_attendance',
  {
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    eventId: uuid()
      .notNull()
      .references(() => events.id, { onDelete: 'cascade' }),
    status: text({ enum: ['going', 'attended'] }).notNull(),
    updatedAt: tstz().notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.eventId] })],
);

export type UserRow = typeof users.$inferSelect;
