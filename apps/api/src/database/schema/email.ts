import { sql } from 'drizzle-orm';
import type { LocalizedText } from '@eventloop/shared';
import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { id, tstz } from './columns';
import { events } from './events';
import { users } from './users';

/** Clock-triggered emails of one event (see EmailAutomationInput). */
export const emailAutomations = pgTable(
  'email_automations',
  {
    id: id(),
    eventId: uuid()
      .notNull()
      .references(() => events.id, { onDelete: 'cascade' }),
    trigger: text({ enum: ['before_start', 'at_start', 'after_end'] }).notNull(),
    offsetMinutes: integer().notNull().default(0),
    audiences: text({ enum: ['favorites', 'going', 'attended'] })
      .array()
      .notNull(),
    subject: jsonb().$type<LocalizedText>().notNull(),
    body: jsonb().$type<LocalizedText>().notNull(),
    enabled: boolean().notNull().default(true),
    createdAt: tstz().notNull().defaultNow(),
  },
  (t) => [index('email_automations_event').on(t.eventId)],
);

/** Every email we tried to send; also dedupes the automatic reminders. */
export const emailLog = pgTable(
  'email_log',
  {
    id: id(),
    kind: text({ enum: ['invitation', 'reminder', 'thanks', 'custom'] }).notNull(),
    automatic: boolean().notNull().default(false),
    userId: uuid().references(() => users.id, { onDelete: 'set null' }),
    toEmail: text().notNull(),
    recipientName: text().notNull().default(''),
    eventId: uuid().references(() => events.id, { onDelete: 'set null' }),
    subject: text().notNull(),
    status: text({ enum: ['sent', 'failed'] }).notNull(),
    error: text(),
    automationId: uuid().references(() => emailAutomations.id, { onDelete: 'set null' }),
    createdAt: tstz().notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('email_log_reminder_once')
      .on(t.userId, t.eventId)
      .where(sql`${t.kind} = 'reminder' and ${t.automatic}`),
    uniqueIndex('email_log_automation_once')
      .on(t.automationId, t.userId)
      .where(sql`${t.automationId} is not null`),
    index('email_log_created_at').on(t.createdAt),
  ],
);

export type EmailLogRow = typeof emailLog.$inferSelect;
export type EmailAutomationRow = typeof emailAutomations.$inferSelect;
