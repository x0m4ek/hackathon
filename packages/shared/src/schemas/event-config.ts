import { z } from 'zod';
import { LocaleSchema, LocalizedTextSchema, OptionalLocalizedTextSchema } from '../i18n.js';
import { IsoDateTimeSchema, SlugSchema, TimeZoneSchema, refineTimeRange } from './common.js';
import { SESSION_RANGE_MESSAGE, SessionKindSchema, SessionStatusSchema } from './session.js';

const KeySchema = SlugSchema;

const RoomConfig = z.object({
  key: KeySchema,
  name: LocalizedTextSchema,
  building: z
    .string()
    .nullish()
    .transform((v) => v || null),
  floor: z
    .string()
    .nullish()
    .transform((v) => v || null),
  capacity: z
    .number()
    .int()
    .positive()
    .nullish()
    .transform((v) => v ?? null),
});

const SpeakerConfig = z.object({
  key: KeySchema,
  name: z.string().trim().min(1),
  title: OptionalLocalizedTextSchema,
  company: z
    .string()
    .nullish()
    .transform((v) => v || null),
  bio: OptionalLocalizedTextSchema,
  photoUrl: z
    .url()
    .nullish()
    .transform((v) => v || null),
});

const SessionConfig = z
  .object({
    key: KeySchema,
    roomKey: KeySchema,
    speakerKeys: z.array(KeySchema).default([]),
    title: LocalizedTextSchema,
    description: OptionalLocalizedTextSchema,
    kind: SessionKindSchema,
    track: z
      .string()
      .nullish()
      .transform((v) => v || null),
    status: SessionStatusSchema.default('scheduled'),
    startsAt: IsoDateTimeSchema,
    endsAt: IsoDateTimeSchema,
  })
  .superRefine(refineTimeRange(SESSION_RANGE_MESSAGE));

/** A whole event in one file: the unit of reuse between events. */
export const EventConfigSchema = z
  .object({
    slug: SlugSchema,
    name: LocalizedTextSchema,
    description: OptionalLocalizedTextSchema,
    startsAt: IsoDateTimeSchema,
    endsAt: IsoDateTimeSchema,
    timezone: TimeZoneSchema,
    venueName: z.string().trim().min(1),
    venueAddress: z.string().trim().default(''),
    defaultLocale: LocaleSchema.default('en'),
    rooms: z.array(RoomConfig).default([]),
    speakers: z.array(SpeakerConfig).default([]),
    sessions: z.array(SessionConfig).default([]),
  })
  .superRefine(refineTimeRange('Event must end after it starts'))
  .superRefine((config, ctx) => {
    const roomKeys = uniqueKeys(config.rooms, 'rooms', ctx);
    const speakerKeys = uniqueKeys(config.speakers, 'speakers', ctx);
    uniqueKeys(config.sessions, 'sessions', ctx);

    config.sessions.forEach((session, i) => {
      if (!roomKeys.has(session.roomKey)) {
        ctx.addIssue({
          code: 'custom',
          message: `Unknown room "${session.roomKey}"`,
          path: ['sessions', i, 'roomKey'],
        });
      }
      session.speakerKeys.forEach((key, j) => {
        if (!speakerKeys.has(key)) {
          ctx.addIssue({
            code: 'custom',
            message: `Unknown speaker "${key}"`,
            path: ['sessions', i, 'speakerKeys', j],
          });
        }
      });
    });
  });

export type EventConfig = z.infer<typeof EventConfigSchema>;

function uniqueKeys(
  items: { key: string }[],
  collection: string,
  ctx: z.RefinementCtx,
): Set<string> {
  const seen = new Set<string>();
  items.forEach((item, i) => {
    if (seen.has(item.key)) {
      ctx.addIssue({
        code: 'custom',
        message: `Duplicate key "${item.key}"`,
        path: [collection, i, 'key'],
      });
    }
    seen.add(item.key);
  });
  return seen;
}
