import { index, pgTable, primaryKey, text, uuid } from 'drizzle-orm/pg-core';
import { id, tstz } from './columns';
import { events } from './events';
import { users } from './users';
import { sessions } from './sessions';

export const attendees = pgTable('attendees', {
  id: id(),
  eventId: uuid()
    .notNull()
    .references(() => events.id, { onDelete: 'cascade' }),
  tokenHash: text().notNull().unique(),
  /** Set by the first QR scan from this device; counts as one check-in until a user owns it. */
  checkedInAt: tstz(),
  /** The account that later checked in from this device; its scan is then counted on the user. */
  userId: uuid().references(() => users.id, { onDelete: 'set null' }),
  createdAt: tstz().notNull().defaultNow(),
});

export const scheduleItems = pgTable(
  'schedule_items',
  {
    attendeeId: uuid()
      .notNull()
      .references(() => attendees.id, { onDelete: 'cascade' }),
    sessionId: uuid()
      .notNull()
      .references(() => sessions.id, { onDelete: 'cascade' }),
    createdAt: tstz().notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.attendeeId, t.sessionId] }), index().on(t.createdAt)],
);

export type AttendeeRow = typeof attendees.$inferSelect;
