import { Inject, Injectable } from '@nestjs/common';
import { asc, count, desc, eq } from 'drizzle-orm';
import { DB, type Database } from '../../database';
import { attendees, scheduleItems, sessions } from '../../database/schema';
import type { EventInsightsReader } from '../ports/event-insights.reader';

@Injectable()
export class DrizzleEventInsightsReader implements EventInsightsReader {
  constructor(@Inject(DB) private readonly db: Database) {}

  async attendeeCount(eventId: string): Promise<number> {
    const [row] = await this.db
      .select({ n: count() })
      .from(attendees)
      .where(eq(attendees.eventId, eventId));
    return row?.n ?? 0;
  }

  starCounts(eventId: string): Promise<{ sessionId: string; count: number }[]> {
    return this.db
      .select({ sessionId: scheduleItems.sessionId, count: count() })
      .from(scheduleItems)
      .innerJoin(sessions, eq(sessions.id, scheduleItems.sessionId))
      .where(eq(sessions.eventId, eventId))
      .groupBy(scheduleItems.sessionId)
      .orderBy(desc(count()), asc(scheduleItems.sessionId));
  }
}
