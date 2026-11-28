import { SESSION_KINDS, SESSION_STATUSES } from '@eventloop/shared';
import { index, pgEnum, pgTable, primaryKey, text, unique, uuid } from 'drizzle-orm/pg-core';
import { emptyLocalized, id, localized, tstz } from './columns';
import { events } from './events';
import { rooms } from './rooms';
import { speakers } from './speakers';

export const sessionKind = pgEnum('session_kind', SESSION_KINDS);
export const sessionStatus = pgEnum('session_status', SESSION_STATUSES);

export const sessions = pgTable(
  'sessions',
  {
    id: id(),
    eventId: uuid()
      .notNull()
      .references(() => events.id, { onDelete: 'cascade' }),
    key: text().notNull(),
    // restrict: a room that still hosts sessions cannot be deleted
    roomId: uuid()
      .notNull()
      .references(() => rooms.id, { onDelete: 'restrict' }),
    title: localized().notNull(),
    description: localized().notNull().default(emptyLocalized),
    kind: sessionKind().notNull(),
    track: text(),
    status: sessionStatus().notNull().default('scheduled'),
    startsAt: tstz().notNull(),
    endsAt: tstz().notNull(),
    coverUrl: text(),
    updatedAt: tstz()
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [unique().on(t.eventId, t.key), index().on(t.eventId, t.startsAt)],
);

export const sessionSpeakers = pgTable(
  'session_speakers',
  {
    sessionId: uuid()
      .notNull()
      .references(() => sessions.id, { onDelete: 'cascade' }),
    speakerId: uuid()
      .notNull()
      .references(() => speakers.id, { onDelete: 'cascade' }),
  },
  (t) => [primaryKey({ columns: [t.sessionId, t.speakerId] })],
);

export type SessionRow = typeof sessions.$inferSelect;
export type NewSessionRow = typeof sessions.$inferInsert;
