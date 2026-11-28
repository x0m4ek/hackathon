import { integer, pgTable, real, text, unique, uuid } from 'drizzle-orm/pg-core';
import { id, localized } from './columns';
import { events } from './events';

export const floors = pgTable(
  'floors',
  {
    id: id(),
    eventId: uuid()
      .notNull()
      .references(() => events.id, { onDelete: 'cascade' }),
    key: text().notNull(),
    name: localized().notNull(),
    level: integer().notNull().default(0),
    planUrl: text(),
    modelUrl: text(),
    aspect: real().notNull().default(1.5),
  },
  (t) => [unique().on(t.eventId, t.key)],
);

export type FloorRow = typeof floors.$inferSelect;
