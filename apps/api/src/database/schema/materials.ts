import { MATERIAL_KINDS } from '@eventloop/shared';
import { bigint, index, integer, pgEnum, pgTable, text, uuid } from 'drizzle-orm/pg-core';
import { id, tstz } from './columns';
import { events } from './events';
import { sessions } from './sessions';

export const materialKind = pgEnum('material_kind', MATERIAL_KINDS);

/** Slides, files and links attached to a session, in display order. */
export const sessionMaterials = pgTable(
  'session_materials',
  {
    id: id(),
    sessionId: uuid()
      .notNull()
      .references(() => sessions.id, { onDelete: 'cascade' }),
    kind: materialKind().notNull(),
    title: text().notNull(),
    url: text().notNull(),
    mime: text(),
    sizeBytes: bigint({ mode: 'number' }),
    sortOrder: integer().notNull().default(0),
    createdAt: tstz().notNull().defaultNow(),
  },
  (t) => [index().on(t.sessionId)],
);

/** Photo gallery of an event, in display order. */
export const eventPhotos = pgTable(
  'event_photos',
  {
    id: id(),
    eventId: uuid()
      .notNull()
      .references(() => events.id, { onDelete: 'cascade' }),
    url: text().notNull(),
    caption: text(),
    sortOrder: integer().notNull().default(0),
    createdAt: tstz().notNull().defaultNow(),
  },
  (t) => [index().on(t.eventId)],
);

export type SessionMaterialRow = typeof sessionMaterials.$inferSelect;
export type EventPhotoRow = typeof eventPhotos.$inferSelect;
