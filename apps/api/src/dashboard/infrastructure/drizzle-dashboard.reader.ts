import type { Bucket, Dashboard, SessionKind } from '@eventloop/shared';
import { Inject, Injectable } from '@nestjs/common';
import {
  type AnyColumn,
  type SQL,
  and,
  asc,
  desc,
  eq,
  gt,
  gte,
  isNotNull,
  lt,
  min,
  ne,
  sql,
} from 'drizzle-orm';
import { DB, type Database } from '../../database';
import {
  announcements,
  attendees,
  events,
  rooms,
  scheduleItems,
  sessions,
} from '../../database/schema';
import type { ActivityFilter, DashboardReader, EventActivity } from '../ports/dashboard.reader';

/** `column` inside `[from, to)`; unbounded sides add no condition. */
const inRange = (column: AnyColumn, { from, to }: ActivityFilter): SQL =>
  and(from ? gte(column, from) : undefined, to ? lt(column, to) : undefined) ?? sql`true`;

const forEvent = (column: AnyColumn, eventId?: string): SQL =>
  eventId ? eq(column, eventId) : sql`true`;

@Injectable()
export class DrizzleDashboardReader implements DashboardReader {
  constructor(@Inject(DB) private readonly db: Database) {}

  eventActivity(filter: ActivityFilter): Promise<EventActivity[]> {
    const counted = (from: SQL) => sql<number>`(select count(*)::int ${from})`;
    return this.db
      .select({
        id: events.id,
        slug: events.slug,
        name: events.name,
        startsAt: events.startsAt,
        endsAt: events.endsAt,
        sessions: counted(
          sql`from ${sessions} where ${sessions.eventId} = ${events.id} and ${inRange(sessions.startsAt, filter)}`,
        ),
        attendees: counted(
          sql`from ${attendees} where ${attendees.eventId} = ${events.id} and ${inRange(attendees.createdAt, filter)}`,
        ),
        stars: counted(
          sql`from ${scheduleItems} join ${sessions} on ${sessions.id} = ${scheduleItems.sessionId}
              where ${sessions.eventId} = ${events.id} and ${inRange(scheduleItems.createdAt, filter)}`,
        ),
        announcements: counted(
          sql`from ${announcements} where ${announcements.eventId} = ${events.id} and ${inRange(announcements.createdAt, filter)}`,
        ),
      })
      .from(events)
      .where(forEvent(events.id, filter.eventId))
      .orderBy(desc(events.startsAt));
  }

  // ponytail: one correlated count per bucket; fine for ≤ ~100 buckets, switch to GROUP BY + join if ranges grow.
  async series(
    filter: ActivityFilter & { from: Date; to: Date },
    bucket: Bucket,
    tz: string,
  ): Promise<Dashboard['series']> {
    const local = (column: AnyColumn) => sql`date_trunc(${bucket}, ${column} at time zone ${tz})`;
    const { rows } = await this.db.execute<{ t: Date; attendees: number; stars: number }>(sql`
      with buckets as (
        select generate_series(
          date_trunc(${bucket}, ${filter.from.toISOString()}::timestamptz at time zone ${tz}),
          ${filter.to.toISOString()}::timestamptz at time zone ${tz} - interval '1 microsecond',
          ('1 ' || ${bucket})::interval
        ) as b
      )
      select b at time zone ${tz} as t,
        (select count(*)::int from ${attendees}
          where ${local(attendees.createdAt)} = b and ${forEvent(attendees.eventId, filter.eventId)}) as attendees,
        (select count(*)::int from ${scheduleItems} join ${sessions} on ${sessions.id} = ${scheduleItems.sessionId}
          where ${local(scheduleItems.createdAt)} = b and ${forEvent(sessions.eventId, filter.eventId)}) as stars
      from buckets order by b`);
    return rows.map((r) => ({
      t: new Date(r.t).toISOString(),
      attendees: r.attendees,
      stars: r.stars,
    }));
  }

  topSessions(filter: ActivityFilter, limit: number): Promise<Dashboard['topSessions']> {
    const stars = sql<number>`count(*)::int`;
    return this.db
      .select({
        sessionId: sessions.id,
        eventSlug: events.slug,
        title: sessions.title,
        stars,
      })
      .from(scheduleItems)
      .innerJoin(sessions, eq(sessions.id, scheduleItems.sessionId))
      .innerJoin(events, eq(events.id, sessions.eventId))
      .where(and(inRange(scheduleItems.createdAt, filter), forEvent(events.id, filter.eventId)))
      .groupBy(sessions.id, events.slug, sessions.title)
      .orderBy(desc(stars), sessions.id)
      .limit(limit);
  }

  kinds(filter: ActivityFilter): Promise<{ kind: SessionKind; count: number }[]> {
    const n = sql<number>`count(*)::int`;
    return this.db
      .select({ kind: sessions.kind, count: n })
      .from(sessions)
      .where(and(inRange(sessions.startsAt, filter), forEvent(sessions.eventId, filter.eventId)))
      .groupBy(sessions.kind)
      .orderBy(desc(n));
  }

  async engagement(filter: ActivityFilter): Promise<Dashboard['engagement']> {
    const [row] = await this.db
      .select({
        attendees: sql<number>`count(*)::int`,
        withSaves: sql<number>`count(*) filter (where exists (
          select 1 from ${scheduleItems} where ${scheduleItems.attendeeId} = ${attendees.id}))::int`,
      })
      .from(attendees)
      .where(
        and(inRange(attendees.createdAt, filter), forEvent(attendees.eventId, filter.eventId)),
      );
    return row ?? { attendees: 0, withSaves: 0 };
  }

  heatmap(filter: ActivityFilter, tz: string): Promise<Dashboard['heatmap']> {
    const local = sql`${attendees.createdAt} at time zone ${tz}`;
    const weekday = sql<number>`(extract(isodow from ${local}) - 1)::int`;
    const hour = sql<number>`extract(hour from ${local})::int`;
    return (
      this.db
        .select({ weekday, hour, count: sql<number>`count(*)::int` })
        .from(attendees)
        .where(
          and(inRange(attendees.createdAt, filter), forEvent(attendees.eventId, filter.eventId)),
        )
        // Positional: the tz parameter makes each copy of the expression a different SQL text.
        .groupBy(sql`1`, sql`2`)
    );
  }

  /** Saves of a session, all time: demand doesn't depend on when people saved. */
  private readonly starsOf = sql<number>`(select count(*)::int from ${scheduleItems} where ${scheduleItems.sessionId} = ${sessions.id})`;

  tracks(filter: ActivityFilter): Promise<Dashboard['tracks']> {
    const n = sql<number>`count(*)::int`;
    return this.db
      .select({
        track: sql<string>`${sessions.track}`,
        sessions: n,
        stars: sql<number>`sum(${this.starsOf})::int`,
      })
      .from(sessions)
      .where(
        and(
          isNotNull(sessions.track),
          inRange(sessions.startsAt, filter),
          forEvent(sessions.eventId, filter.eventId),
        ),
      )
      .groupBy(sessions.track)
      .orderBy(desc(n), asc(sessions.track));
  }

  capacity(filter: ActivityFilter, limit: number): Promise<Dashboard['capacity']> {
    return this.db
      .select({
        sessionId: sessions.id,
        eventSlug: events.slug,
        title: sessions.title,
        room: rooms.name,
        capacity: sql<number>`${rooms.capacity}`,
        stars: this.starsOf,
        startsAt: sql<string>`to_json(${sessions.startsAt}) #>> '{}'`,
      })
      .from(sessions)
      .innerJoin(rooms, eq(rooms.id, sessions.roomId))
      .innerJoin(events, eq(events.id, sessions.eventId))
      .where(
        and(
          gt(rooms.capacity, 0),
          ne(sessions.status, 'cancelled'),
          sql`${this.starsOf} > 0`,
          inRange(sessions.startsAt, filter),
          forEvent(sessions.eventId, filter.eventId),
        ),
      )
      .orderBy(sql`${this.starsOf}::float / ${rooms.capacity} desc`, asc(sessions.startsAt))
      .limit(limit);
  }

  async upNext(
    now: Date,
    until: Date,
    eventId: string | undefined,
    limit: number,
  ): Promise<Dashboard['upNext']> {
    const rows = await this.db
      .select({
        sessionId: sessions.id,
        eventSlug: events.slug,
        title: sessions.title,
        room: rooms.name,
        startsAt: sessions.startsAt,
        endsAt: sessions.endsAt,
        stars: this.starsOf,
      })
      .from(sessions)
      .innerJoin(rooms, eq(rooms.id, sessions.roomId))
      .innerJoin(events, eq(events.id, sessions.eventId))
      .where(
        and(
          ne(sessions.status, 'cancelled'),
          gt(sessions.endsAt, now),
          lt(sessions.startsAt, until),
          forEvent(sessions.eventId, eventId),
        ),
      )
      .orderBy(asc(sessions.startsAt))
      .limit(limit);
    return rows.map((r) => ({
      ...r,
      startsAt: r.startsAt.toISOString(),
      endsAt: r.endsAt.toISOString(),
      live: r.startsAt <= now,
    }));
  }

  async firstActivity(eventId?: string): Promise<Date | null> {
    const [row] = await this.db
      .select({ first: min(attendees.createdAt) })
      .from(attendees)
      .where(forEvent(attendees.eventId, eventId));
    return row?.first ? new Date(row.first) : null;
  }
}
