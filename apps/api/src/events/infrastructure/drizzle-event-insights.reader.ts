import type { EventConfig } from '@eventloop/shared';
import { Inject, Injectable } from '@nestjs/common';
import { and, asc, count, desc, eq, inArray } from 'drizzle-orm';
import { DB, type Database } from '../../database';
import {
  attendees,
  categories,
  events,
  floors,
  rooms,
  scheduleItems,
  sessionSpeakers,
  sessions,
  speakers,
} from '../../database/schema';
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

  async exportConfig(eventId: string): Promise<EventConfig | null> {
    const [found] = await this.db
      .select({ event: events, categorySlug: categories.slug })
      .from(events)
      .leftJoin(categories, eq(categories.id, events.categoryId))
      .where(eq(events.id, eventId));
    if (!found) return null;
    const { event, categorySlug } = found;

    const [floorRows, roomRows, speakerRows, sessionRows] = await Promise.all([
      this.db
        .select()
        .from(floors)
        .where(eq(floors.eventId, eventId))
        .orderBy(asc(floors.level), asc(floors.key)),
      this.db.select().from(rooms).where(eq(rooms.eventId, eventId)).orderBy(asc(rooms.key)),
      this.db
        .select()
        .from(speakers)
        .where(eq(speakers.eventId, eventId))
        .orderBy(asc(speakers.key)),
      this.db
        .select()
        .from(sessions)
        .where(eq(sessions.eventId, eventId))
        .orderBy(asc(sessions.startsAt), asc(sessions.key)),
    ]);
    const links = sessionRows.length
      ? await this.db
          .select({ sessionId: sessionSpeakers.sessionId, key: speakers.key })
          .from(sessionSpeakers)
          .innerJoin(speakers, eq(speakers.id, sessionSpeakers.speakerId))
          .where(
            and(
              inArray(
                sessionSpeakers.sessionId,
                sessionRows.map((s) => s.id),
              ),
            ),
          )
      : [];
    const roomKeyById = new Map(roomRows.map((r) => [r.id, r.key]));
    const floorKeyById = new Map(floorRows.map((f) => [f.id, f.key]));

    return {
      slug: event.slug,
      name: event.name,
      description: event.description,
      startsAt: event.startsAt.toISOString(),
      endsAt: event.endsAt.toISOString(),
      timezone: event.timezone,
      venueName: event.venueName,
      venueAddress: event.venueAddress,
      defaultLocale: event.defaultLocale,
      coverUrl: event.coverUrl,
      logoUrl: event.logoUrl,
      categorySlug,
      published: event.published,
      rooms: roomRows.map(({ key, name, building, floor, capacity, zone, floorId, area }) => ({
        key,
        name,
        building,
        floor,
        capacity,
        zone,
        floorKey: floorId ? (floorKeyById.get(floorId) ?? null) : null,
        // An area only means something on a floor; never export one the importer would reject.
        area: floorId && floorKeyById.has(floorId) ? area : null,
      })),
      floors: floorRows.map(({ key, name, level, planUrl, modelUrl, aspect }) => ({
        key,
        name,
        level,
        planUrl,
        modelUrl,
        aspect,
      })),
      speakers: speakerRows.map(({ key, name, title, company, bio, photoUrl }) => ({
        key,
        name,
        title,
        company,
        bio,
        photoUrl,
      })),
      sessions: sessionRows.map((s) => ({
        key: s.key,
        roomKey: roomKeyById.get(s.roomId)!,
        speakerKeys: links.filter((l) => l.sessionId === s.id).map((l) => l.key),
        title: s.title,
        description: s.description,
        kind: s.kind,
        track: s.track,
        status: s.status,
        startsAt: s.startsAt.toISOString(),
        endsAt: s.endsAt.toISOString(),
        coverUrl: s.coverUrl,
      })),
    };
  }
}
