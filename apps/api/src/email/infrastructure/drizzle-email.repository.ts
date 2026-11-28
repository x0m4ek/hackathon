import type { EmailAudience, EmailLogEntry, Locale } from '@eventloop/shared';
import { Inject, Injectable } from '@nestjs/common';
import { and, desc, eq, gt, lte, notExists, sql } from 'drizzle-orm';
import { DB, type Database } from '../../database';
import { emailLog, eventAttendance, events, favorites, users } from '../../database/schema';
import type {
  EmailEvent,
  EmailRepository,
  NewEmailLog,
  Recipient,
} from '../ports/email.repository';

const recipientColumns = {
  id: users.id,
  email: users.email,
  firstName: users.firstName,
  lastName: users.lastName,
  locale: users.locale,
  marketingOptIn: users.marketingOptIn,
};

const eventColumns = {
  id: events.id,
  slug: events.slug,
  name: events.name,
  startsAt: events.startsAt,
  timezone: events.timezone,
  venueName: events.venueName,
  coverUrl: events.coverUrl,
};

@Injectable()
export class DrizzleEmailRepository implements EmailRepository {
  constructor(@Inject(DB) private readonly db: Database) {}

  async findEvent(id: string): Promise<EmailEvent | null> {
    const [row] = await this.db.select(eventColumns).from(events).where(eq(events.id, id));
    return row ?? null;
  }

  async findUser(id: string): Promise<Recipient | null> {
    const [row] = await this.db.select(recipientColumns).from(users).where(eq(users.id, id));
    return row ?? null;
  }

  audience(eventId: string, audience: EmailAudience): Promise<Recipient[]> {
    if (audience === 'favorites') {
      return this.db
        .select(recipientColumns)
        .from(favorites)
        .innerJoin(users, eq(users.id, favorites.userId))
        .where(eq(favorites.eventId, eventId));
    }
    return this.db
      .select(recipientColumns)
      .from(eventAttendance)
      .innerJoin(users, eq(users.id, eventAttendance.userId))
      .where(and(eq(eventAttendance.eventId, eventId), eq(eventAttendance.status, audience)));
  }

  async log(entry: NewEmailLog): Promise<void> {
    await this.db.insert(emailLog).values(entry).onConflictDoNothing();
  }

  async listLog(filter: {
    eventId?: string;
    userId?: string;
    limit: number;
  }): Promise<EmailLogEntry[]> {
    const rows = await this.db
      .select()
      .from(emailLog)
      .where(
        and(
          filter.eventId ? eq(emailLog.eventId, filter.eventId) : undefined,
          filter.userId ? eq(emailLog.userId, filter.userId) : undefined,
        ),
      )
      .orderBy(desc(emailLog.createdAt), desc(emailLog.id))
      .limit(filter.limit);
    return rows.map(({ toEmail, createdAt, ...r }) => ({
      ...r,
      to: toEmail,
      createdAt: createdAt.toISOString(),
    }));
  }

  async unsubscribe(userId: string): Promise<Locale | null> {
    const [row] = await this.db
      .update(users)
      .set({ remindersEnabled: false, marketingOptIn: false })
      .where(eq(users.id, userId))
      .returning({ locale: users.locale });
    return row?.locale ?? null;
  }

  async dueReminders(
    now: Date,
    until: Date,
  ): Promise<Array<{ user: Recipient; event: EmailEvent }>> {
    return this.db
      .select({ user: recipientColumns, event: eventColumns })
      .from(favorites)
      .innerJoin(users, eq(users.id, favorites.userId))
      .innerJoin(events, eq(events.id, favorites.eventId))
      .where(
        and(
          eq(events.published, true),
          gt(events.startsAt, now),
          lte(events.startsAt, until),
          eq(users.remindersEnabled, true),
          notExists(
            this.db
              .select({ one: sql`1` })
              .from(emailLog)
              .where(
                and(
                  eq(emailLog.userId, users.id),
                  eq(emailLog.eventId, events.id),
                  eq(emailLog.kind, 'reminder'),
                  eq(emailLog.automatic, true),
                ),
              ),
          ),
        ),
      );
  }
}
