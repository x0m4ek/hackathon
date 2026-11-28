import { pgTable, text, unique, uuid } from 'drizzle-orm/pg-core';
import { emptyLocalized, id, localized } from './columns';
import { events } from './events';

export const speakers = pgTable(
  'speakers',
  {
    id: id(),
    eventId: uuid()
      .notNull()
      .references(() => events.id, { onDelete: 'cascade' }),
    key: text().notNull(),
    name: text().notNull(),
    title: localized().notNull().default(emptyLocalized),
    company: text(),
    bio: localized().notNull().default(emptyLocalized),
    photoUrl: text(),
  },
  (t) => [unique().on(t.eventId, t.key)],
);

export type SpeakerRow = typeof speakers.$inferSelect;
export type NewSpeakerRow = typeof speakers.$inferInsert;
