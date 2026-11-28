import { index, pgEnum, pgTable, uuid } from 'drizzle-orm/pg-core';
import { id, localized, tstz } from './columns';
import { events } from './events';

export const announcementLevel = pgEnum('announcement_level', ['info', 'warning']);

export const announcements = pgTable(
  'announcements',
  {
    id: id(),
    eventId: uuid()
      .notNull()
      .references(() => events.id, { onDelete: 'cascade' }),
    message: localized().notNull(),
    level: announcementLevel().notNull().default('info'),
    createdAt: tstz().notNull().defaultNow(),
  },
  (t) => [index().on(t.eventId, t.createdAt)],
);

export type AnnouncementRow = typeof announcements.$inferSelect;
