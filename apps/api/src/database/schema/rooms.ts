import type { MapArea } from '@eventloop/shared';
import { ZONE_KINDS } from '@eventloop/shared';
import { integer, jsonb, pgEnum, pgTable, text, unique, uuid } from 'drizzle-orm/pg-core';
import { id, localized } from './columns';
import { events } from './events';
import { floors } from './floors';

export const zoneKind = pgEnum('zone_kind', ZONE_KINDS);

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
    zone: zoneKind().notNull().default('room'),
    floorId: uuid().references(() => floors.id, { onDelete: 'set null' }),
    area: jsonb().$type<MapArea>(),
  },
  (t) => [unique().on(t.eventId, t.key)],
);

export type RoomRow = typeof rooms.$inferSelect;
export type NewRoomRow = typeof rooms.$inferInsert;
