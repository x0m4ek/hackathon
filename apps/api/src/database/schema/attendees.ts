import { pgTable, primaryKey, text, uuid } from 'drizzle-orm/pg-core';
import { id, tstz } from './columns';
import { events } from './events';
import { sessions } from './sessions';

export const attendees = pgTable('attendees', {
  id: id(),
  eventId: uuid()
    .notNull()
    .references(() => events.id, { onDelete: 'cascade' }),
  tokenHash: text().notNull().unique(),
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
  },
  (t) => [primaryKey({ columns: [t.attendeeId, t.sessionId] })],
);

export type AttendeeRow = typeof attendees.$inferSelect;
