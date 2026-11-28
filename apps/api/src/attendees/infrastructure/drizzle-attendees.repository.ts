import { Inject, Injectable } from '@nestjs/common';
import { and, asc, count, eq } from 'drizzle-orm';
import { DB, type Database } from '../../database';
import { attendees, scheduleItems, sessions } from '../../database/schema';
import type { AttendeeIdentity, AttendeesRepository } from '../ports/attendees.repository';

@Injectable()
export class DrizzleAttendeesRepository implements AttendeesRepository {
  constructor(@Inject(DB) private readonly db: Database) {}

  async create(eventId: string, tokenHash: string): Promise<AttendeeIdentity> {
    const [row] = await this.db
      .insert(attendees)
      .values({ eventId, tokenHash })
      .returning({ id: attendees.id, eventId: attendees.eventId });
    return row!;
  }

  async findByTokenHash(tokenHash: string): Promise<AttendeeIdentity | null> {
    const [row] = await this.db
      .select({ id: attendees.id, eventId: attendees.eventId })
      .from(attendees)
      .where(eq(attendees.tokenHash, tokenHash));
    return row ?? null;
  }

  async sessionBelongsToEvent(eventId: string, sessionId: string): Promise<boolean> {
    const [row] = await this.db
      .select({ n: count() })
      .from(sessions)
      .where(and(eq(sessions.eventId, eventId), eq(sessions.id, sessionId)));
    return (row?.n ?? 0) > 0;
  }

  async listSchedule(attendeeId: string): Promise<string[]> {
    const rows = await this.db
      .select({ sessionId: scheduleItems.sessionId })
      .from(scheduleItems)
      .innerJoin(sessions, eq(sessions.id, scheduleItems.sessionId))
      .where(eq(scheduleItems.attendeeId, attendeeId))
      .orderBy(asc(sessions.startsAt));
    return rows.map((r) => r.sessionId);
  }

  async addToSchedule(attendeeId: string, sessionId: string): Promise<void> {
    await this.db.insert(scheduleItems).values({ attendeeId, sessionId }).onConflictDoNothing();
  }

  async removeFromSchedule(attendeeId: string, sessionId: string): Promise<void> {
    await this.db
      .delete(scheduleItems)
      .where(and(eq(scheduleItems.attendeeId, attendeeId), eq(scheduleItems.sessionId, sessionId)));
  }
}
