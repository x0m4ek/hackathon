import { z } from 'zod';
import { LocaleSchema, LocalizedTextSchema, OptionalLocalizedTextSchema } from '../i18n.js';
import {
  IdSchema,
  IsoDateTimeSchema,
  OptionalImageUrlSchema,
  SlugSchema,
  TimeZoneSchema,
  partialUpdate,
  refineTimeRange,
} from './common.js';

export const EventSchema = z.object({
  id: IdSchema,
  slug: SlugSchema,
  name: LocalizedTextSchema,
  description: OptionalLocalizedTextSchema,
  startsAt: IsoDateTimeSchema,
  endsAt: IsoDateTimeSchema,
  timezone: TimeZoneSchema,
  venueName: z.string(),
  venueAddress: z.string(),
  defaultLocale: LocaleSchema,
  /** Wide cover photo on the event page and in the directory; null = the web app picks a stock photo. */
  coverUrl: z.string().nullable(),
  /** Square logo shown on the event page; null = LinkUp mark. */
  logoUrl: z.string().nullable(),
  categoryId: IdSchema.nullable(),
  /** Unpublished events are left out of the public directory (still reachable by direct link). */
  published: z.boolean(),
  simulatedNow: IsoDateTimeSchema.nullable(),
  simulatedSetAt: IsoDateTimeSchema.nullable(),
  createdAt: IsoDateTimeSchema,
  updatedAt: IsoDateTimeSchema,
});
export type Event = z.infer<typeof EventSchema>;

const EventFields = z.object({
  slug: SlugSchema,
  name: LocalizedTextSchema,
  description: OptionalLocalizedTextSchema,
  startsAt: IsoDateTimeSchema,
  endsAt: IsoDateTimeSchema,
  timezone: TimeZoneSchema,
  venueName: z.string().trim().min(1),
  venueAddress: z.string().trim().default(''),
  defaultLocale: LocaleSchema.default('en'),
  coverUrl: OptionalImageUrlSchema,
  logoUrl: OptionalImageUrlSchema,
  categoryId: IdSchema.nullish().transform((v) => v ?? null),
  published: z.boolean().default(true),
});

const EVENT_RANGE = 'Event must end after it starts';
export const CreateEventInput = EventFields.superRefine(refineTimeRange(EVENT_RANGE));
export type CreateEventInput = z.infer<typeof CreateEventInput>;
export const UpdateEventInput = partialUpdate(EventFields).superRefine(
  refineTimeRange(EVENT_RANGE),
);
export type UpdateEventInput = z.infer<typeof UpdateEventInput>;

export const SetClockInput = z.object({ simulatedNow: IsoDateTimeSchema.nullable() });
export type SetClockInput = z.infer<typeof SetClockInput>;
