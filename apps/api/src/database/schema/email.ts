import { sql } from 'drizzle-orm';
import { boolean, index, pgTable, text, uniqueIndex, uuid } from 'drizzle-orm/pg-core';
import { id, tstz } from './columns';
import { events } from './events';
import { users } from './users';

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
    createdAt: tstz().notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('email_log_reminder_once')
      .on(t.userId, t.eventId)
      .where(sql`${t.kind} = 'reminder' and ${t.automatic}`),
    index('email_log_created_at').on(t.createdAt),
  ],
);

export type EmailLogRow = typeof emailLog.$inferSelect;
