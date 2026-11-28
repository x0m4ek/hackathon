import type { PublicEvent } from '@eventloop/shared';
import { Inject, Injectable } from '@nestjs/common';
import { asc, desc, eq, inArray } from 'drizzle-orm';
import {
  DB,
  type Database,
  toAnnouncement,
  toEvent,
  toFloor,
  toRoom,
  toSession,
  toSpeaker,
} from '../../database';
import {
  announcements,
  events,
  floors,
  rooms,
  sessionSpeakers,
  sessions,
  speakers,
} from '../../database/schema';
import type { PublicEventReader } from '../ports/public-event.reader';

const ANNOUNCEMENTS_LIMIT = 5;

@Injectable()
export class DrizzlePublicEventReader implements PublicEventReader {
  constructor(@Inject(DB) private readonly db: Database) {}

  async getBySlug(slug: string): Promise<PublicEvent | null> {
    const [event] = await this.db.select().from(events).where(eq(events.slug, slug));
    if (!event) return null;

    const [floorRows, roomRows, speakerRows, sessionRows, announcementRows] = await Promise.all([
      this.db
        .select()
        .from(floors)
        .where(eq(floors.eventId, event.id))
        .orderBy(asc(floors.level), asc(floors.key)),
      this.db.select().from(rooms).where(eq(rooms.eventId, event.id)).orderBy(asc(rooms.key)),
      this.db
        .select()
        .from(speakers)
        .where(eq(speakers.eventId, event.id))
        .orderBy(asc(speakers.name)),
      this.db
        .select()
        .from(sessions)
        .where(eq(sessions.eventId, event.id))
        .orderBy(asc(sessions.startsAt), asc(sessions.key)),
      this.db
        .select()
        .from(announcements)
        .where(eq(announcements.eventId, event.id))
        .orderBy(desc(announcements.createdAt))
        .limit(ANNOUNCEMENTS_LIMIT),
    ]);

    const links = sessionRows.length
      ? await this.db
          .select()
          .from(sessionSpeakers)
          .where(
            inArray(
              sessionSpeakers.sessionId,
              sessionRows.map((s) => s.id),
            ),
          )
      : [];
    const speakersBySession = new Map<string, string[]>();
    for (const link of links) {
      speakersBySession.set(link.sessionId, [
        ...(speakersBySession.get(link.sessionId) ?? []),
        link.speakerId,
      ]);
    }

    return {
      event: toEvent(event),
      floors: floorRows.map(toFloor),
      rooms: roomRows.map(toRoom),
      speakers: speakerRows.map(toSpeaker),
      sessions: sessionRows.map((s) => toSession(s, speakersBySession.get(s.id) ?? [])),
      announcements: announcementRows.map(toAnnouncement),
    };
  }
}
