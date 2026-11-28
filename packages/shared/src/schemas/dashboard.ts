import { z } from 'zod';
import { DatePresetSchema } from '../date-range.js';
import { LocalizedTextSchema } from '../i18n.js';
import { IdSchema, TimeZoneSchema } from './common.js';
import { SessionKindSchema } from './session.js';

const DaySchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD');

/** `GET /admin/dashboard` query: a preset or a custom `from`–`to` (both days included), counted in `tz`. */
export const DashboardQuery = z.object({
  preset: DatePresetSchema.optional(),
  from: DaySchema.optional(),
  to: DaySchema.optional(),
  tz: TimeZoneSchema.default('UTC'),
  eventId: IdSchema.optional(),
});
export type DashboardQuery = z.infer<typeof DashboardQuery>;

const count = z.number().int();

export const DashboardSchema = z.object({
  range: z.object({
    preset: z.union([DatePresetSchema, z.literal('custom')]),
    from: z.string().nullable(),
    to: z.string().nullable(),
    bucket: z.enum(['hour', 'day', 'week']),
  }),
  totals: z.object({
    /** Events running at any point in the range. */
    events: count,
    /** Sessions starting in the range. */
    sessions: count,
    /** Attendees who opened an event for the first time in the range. */
    attendees: count,
    /** Sessions added to personal schedules in the range. */
    stars: count,
    announcements: count,
    /** Browser tabs connected right now (ignores the range). */
    online: count,
  }),
  /** The same counts for the period right before the range; null for all time. */
  previous: z
    .object({ sessions: count, attendees: count, stars: count, announcements: count })
    .nullable(),
  series: z.array(z.object({ t: z.string(), attendees: count, stars: count })),
  events: z.array(
    z.object({
      id: IdSchema,
      slug: z.string(),
      name: LocalizedTextSchema,
      startsAt: z.string(),
      endsAt: z.string(),
      sessions: count,
      attendees: count,
      stars: count,
      online: count,
    }),
  ),
  topSessions: z.array(
    z.object({
      sessionId: IdSchema,
      eventSlug: z.string(),
      title: LocalizedTextSchema,
      stars: count,
    }),
  ),
  kinds: z.array(z.object({ kind: SessionKindSchema, count })),
  /** Attendees who joined in the range, and how many of them saved at least one session. */
  engagement: z.object({ attendees: count, withSaves: count }),
  /** Attendee joins by local weekday (0 = Monday) and hour; empty cells are omitted. */
  heatmap: z.array(
    z.object({ weekday: z.number().int().min(0).max(6), hour: z.number().int(), count }),
  ),
  /** Sessions in the range by track, with how often they were saved (all time). */
  tracks: z.array(z.object({ track: z.string(), sessions: count, stars: count })),
  /** Saved sessions in rooms with a known capacity, highest saves-to-seats ratio first. */
  capacity: z.array(
    z.object({
      sessionId: IdSchema,
      eventSlug: z.string(),
      title: LocalizedTextSchema,
      room: LocalizedTextSchema,
      capacity: count,
      stars: count,
      startsAt: z.string(),
    }),
  ),
  /** Sessions running now or starting within three hours (ignores the range). */
  upNext: z.array(
    z.object({
      sessionId: IdSchema,
      eventSlug: z.string(),
      title: LocalizedTextSchema,
      room: LocalizedTextSchema,
      startsAt: z.string(),
      endsAt: z.string(),
      stars: count,
      live: z.boolean(),
    }),
  ),
});
export type Dashboard = z.infer<typeof DashboardSchema>;
