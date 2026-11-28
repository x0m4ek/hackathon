import {
  type Dashboard,
  type DashboardQuery,
  bucketFor,
  previousRange,
  resolveDateRange,
} from '@eventloop/shared';
import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '../../common/clock';
import { REALTIME_PUBLISHER, type RealtimePublisher } from '../../realtime';
import {
  DASHBOARD_READER,
  type DashboardReader,
  type EventActivity,
} from '../ports/dashboard.reader';

const TOP_SESSIONS = 8;
const CAPACITY_ROWS = 6;
const UP_NEXT_ROWS = 6;
const UP_NEXT_WINDOW_MS = 3 * 3_600_000;
const WEEK_MS = 7 * 86_400_000;

const sum = (rows: EventActivity[], key: 'sessions' | 'attendees' | 'stars' | 'announcements') =>
  rows.reduce((n, r) => n + r[key], 0);

const totalsOf = (rows: EventActivity[]) => ({
  sessions: sum(rows, 'sessions'),
  attendees: sum(rows, 'attendees'),
  stars: sum(rows, 'stars'),
  announcements: sum(rows, 'announcements'),
});

@Injectable()
export class DashboardService {
  constructor(
    @Inject(DASHBOARD_READER) private readonly reader: DashboardReader,
    @Inject(REALTIME_PUBLISHER) private readonly realtime: RealtimePublisher,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async get(query: DashboardQuery): Promise<Dashboard> {
    const now = this.clock.now();
    const range = resolveDateRange(query, now);
    const filter = { from: range.from, to: range.to, eventId: query.eventId };

    // The chart needs real ends even for "all time": from the first activity (or a week back) to now.
    // …and never past now: future buckets would draw a fake drop to zero.
    const chartTo = range.to && range.to < now ? range.to : now;
    const chartFrom =
      range.from ??
      (await this.reader.firstActivity(query.eventId)) ??
      new Date(now.getTime() - WEEK_MS);
    const bucket = bucketFor(chartFrom, chartTo);

    const [all, series, topSessions, kinds, before, engagement, heatmap, tracks, capacity, upNext] =
      await Promise.all([
        this.reader.eventActivity(filter),
        this.reader.series({ ...filter, from: chartFrom, to: chartTo }, bucket, query.tz),
        this.reader.topSessions(filter, TOP_SESSIONS),
        this.reader.kinds(filter),
        range.from && range.to
          ? this.reader.eventActivity({
              ...previousRange(range.from, range.to),
              eventId: query.eventId,
            })
          : null,
        this.reader.engagement(filter),
        this.reader.heatmap(filter, query.tz),
        this.reader.tracks(filter),
        this.reader.capacity(filter, CAPACITY_ROWS),
        this.reader.upNext(
          now,
          new Date(now.getTime() + UP_NEXT_WINDOW_MS),
          query.eventId,
          UP_NEXT_ROWS,
        ),
      ]);

    // An event belongs to the range if it runs during it or saw any activity in it.
    const overlaps = (e: EventActivity) =>
      (!range.to || e.startsAt < range.to) && (!range.from || e.endsAt >= range.from);
    const active = all.filter(
      (e) => overlaps(e) || e.sessions + e.attendees + e.stars + e.announcements > 0,
    );
    const online = await Promise.all(active.map((e) => this.realtime.onlineCount(e.id)));

    return {
      range: {
        preset: range.preset,
        from: range.from?.toISOString() ?? null,
        to: range.to?.toISOString() ?? null,
        bucket,
      },
      totals: {
        events: active.length,
        ...totalsOf(active),
        online: online.reduce((n, x) => n + x, 0),
      },
      previous: before ? totalsOf(before) : null,
      series,
      events: active.map((e, i) => ({
        id: e.id,
        slug: e.slug,
        name: e.name,
        startsAt: e.startsAt.toISOString(),
        endsAt: e.endsAt.toISOString(),
        sessions: e.sessions,
        attendees: e.attendees,
        stars: e.stars,
        online: online[i]!,
      })),
      topSessions,
      kinds,
      engagement,
      heatmap,
      tracks,
      capacity,
      upNext,
    };
  }
}
