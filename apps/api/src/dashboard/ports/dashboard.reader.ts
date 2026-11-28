import type { Bucket, Dashboard, SessionKind } from '@eventloop/shared';

export const DASHBOARD_READER = Symbol('DASHBOARD_READER');

/** Half-open `[from, to)`; null bounds are unbounded. `eventId` narrows to one event. */
export interface ActivityFilter {
  from: Date | null;
  to: Date | null;
  eventId?: string;
}

export interface EventActivity {
  id: string;
  slug: string;
  name: Dashboard['events'][number]['name'];
  startsAt: Date;
  endsAt: Date;
  sessions: number;
  attendees: number;
  stars: number;
  announcements: number;
}

export interface DashboardReader {
  /** Every event (or the one filtered) with its activity counted inside the range. */
  eventActivity(filter: ActivityFilter): Promise<EventActivity[]>;
  /** One point per bucket from `from` to `to`, gaps filled with zeros. */
  series(
    filter: ActivityFilter & { from: Date; to: Date },
    bucket: Bucket,
    tz: string,
  ): Promise<Dashboard['series']>;
  topSessions(filter: ActivityFilter, limit: number): Promise<Dashboard['topSessions']>;
  kinds(filter: ActivityFilter): Promise<{ kind: SessionKind; count: number }[]>;
  engagement(filter: ActivityFilter): Promise<Dashboard['engagement']>;
  heatmap(filter: ActivityFilter, tz: string): Promise<Dashboard['heatmap']>;
  tracks(filter: ActivityFilter): Promise<Dashboard['tracks']>;
  capacity(filter: ActivityFilter, limit: number): Promise<Dashboard['capacity']>;
  /** Not cancelled, running at `now` or starting before `until`. */
  upNext(
    now: Date,
    until: Date,
    eventId: string | undefined,
    limit: number,
  ): Promise<Dashboard['upNext']>;
  /** Earliest attendee or schedule activity, to span an all-time chart. */
  firstActivity(eventId?: string): Promise<Date | null>;
}
