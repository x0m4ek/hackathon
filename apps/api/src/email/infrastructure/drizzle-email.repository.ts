import type { EmailAudience, EmailAutomationInput, EmailLogEntry, Locale } from '@eventloop/shared';
import { Inject, Injectable } from '@nestjs/common';
import { and, asc, desc, eq, gt, lte, notExists, sql } from 'drizzle-orm';
import { DB, type Database } from '../../database';
import {
  emailAutomations,
  emailLog,
  eventAttendance,
  events,
  favorites,
  users,
} from '../../database/schema';
import type {
  AutomationRecord,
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
  remindersEnabled: users.remindersEnabled,
};

const eventColumns = {
  id: events.id,
  slug: events.slug,
  name: events.name,
  startsAt: events.startsAt,
  endsAt: events.endsAt,
  timezone: events.timezone,
  venueName: events.venueName,
  coverUrl: events.coverUrl,
};

const automationColumns = {
  id: emailAutomations.id,
  eventId: emailAutomations.eventId,
  trigger: emailAutomations.trigger,
  offsetMinutes: emailAutomations.offsetMinutes,
  audiences: emailAutomations.audiences,
  subject: emailAutomations.subject,
  body: emailAutomations.body,
  enabled: emailAutomations.enabled,
  sent: sql<number>`(select count(*)::int from email_log l where l.automation_id = ${emailAutomations}.id and l.status = 'sent')`,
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

  listAutomations(eventId: string): Promise<AutomationRecord[]> {
    return this.db
      .select(automationColumns)
      .from(emailAutomations)
      .where(eq(emailAutomations.eventId, eventId))
      .orderBy(asc(emailAutomations.createdAt));
  }

  async findAutomation(id: string): Promise<AutomationRecord | null> {
    const [row] = await this.db
      .select(automationColumns)
      .from(emailAutomations)
      .where(eq(emailAutomations.id, id));
    return row ?? null;
  }

  async createAutomation(eventId: string, input: EmailAutomationInput): Promise<AutomationRecord> {
    const [row] = await this.db
      .insert(emailAutomations)
      .values({ ...input, eventId })
      .returning({ id: emailAutomations.id });
    return (await this.findAutomation(row!.id))!;
  }

  async updateAutomation(
    id: string,
    input: EmailAutomationInput,
  ): Promise<AutomationRecord | null> {
    const [row] = await this.db
      .update(emailAutomations)
      .set(input)
      .where(eq(emailAutomations.id, id))
      .returning({ id: emailAutomations.id });
    return row ? this.findAutomation(row.id) : null;
  }

  async deleteAutomation(id: string): Promise<boolean> {
    const rows = await this.db
      .delete(emailAutomations)
      .where(eq(emailAutomations.id, id))
      .returning({ id: emailAutomations.id });
    return rows.length > 0;
  }

  activeAutomations(): Promise<Array<{ automation: AutomationRecord; event: EmailEvent }>> {
    return this.db
      .select({ automation: automationColumns, event: eventColumns })
      .from(emailAutomations)
      .innerJoin(events, eq(events.id, emailAutomations.eventId))
      .where(and(eq(emailAutomations.enabled, true), eq(events.published, true)));
  }

  async automationRecipients(a: AutomationRecord): Promise<Recipient[]> {
    const done = new Set(
      (
        await this.db
          .select({ userId: emailLog.userId })
          .from(emailLog)
          .where(eq(emailLog.automationId, a.id))
      ).map((r) => r.userId),
    );
    const groups = await Promise.all(a.audiences.map((g) => this.audience(a.eventId, g)));
    const people = new Map(groups.flat().map((r) => [r.id, r]));
    return [...people.values()].filter((r) => !done.has(r.id));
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
    return rows.map(({ toEmail, createdAt, automationId: _automationId, ...r }) => ({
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
