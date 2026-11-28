import { integer, pgTable, text, unique, uuid } from 'drizzle-orm/pg-core';
import { id, localized } from './columns';
import { events } from './events';

export const rooms = pgTable(
  'rooms',
  {
    id: id(),
    eventId: uuid()
      .notNull()
      .references(() => events.id, { onDelete: 'cascade' }),
    key: text().notNull(),
    name: localized().notNull(),
    building: text(),
    floor: text(),
    capacity: integer(),
  },
  (t) => [unique().on(t.eventId, t.key)],
);

export type RoomRow = typeof rooms.$inferSelect;
export type NewRoomRow = typeof rooms.$inferInsert;
