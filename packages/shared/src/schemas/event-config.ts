import { z } from 'zod';
import { LocaleSchema, LocalizedTextSchema, OptionalLocalizedTextSchema } from '../i18n.js';
import {
  IsoDateTimeSchema,
  OptionalImageUrlSchema,
  SlugSchema,
  TimeZoneSchema,
  refineTimeRange,
} from './common.js';
import { FloorConfigSchema, MapAreaSchema, ZoneKindSchema } from './map.js';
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
  zone: ZoneKindSchema.default('room'),
  floorKey: KeySchema.nullish().transform((v) => v ?? null),
  area: MapAreaSchema.nullish().transform((v) => v ?? null),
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
  photoUrl: OptionalImageUrlSchema,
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
    coverUrl: OptionalImageUrlSchema,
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
    coverUrl: OptionalImageUrlSchema,
    logoUrl: OptionalImageUrlSchema,
    /** Must name an existing category; checked by the importer. */
    categorySlug: SlugSchema.nullish().transform((v) => v ?? null),
    published: z.boolean().default(true),
    floors: z.array(FloorConfigSchema).default([]),
    rooms: z.array(RoomConfig).default([]),
    speakers: z.array(SpeakerConfig).default([]),
    sessions: z.array(SessionConfig).default([]),
  })
  .superRefine(refineTimeRange('Event must end after it starts'))
  .superRefine((config, ctx) => {
    const floorKeys = uniqueKeys(config.floors, 'floors', ctx);
    const roomKeys = uniqueKeys(config.rooms, 'rooms', ctx);
    config.rooms.forEach((room, i) => {
      if (room.floorKey && !floorKeys.has(room.floorKey)) {
        ctx.addIssue({
          code: 'custom',
          message: `Unknown floor "${room.floorKey}"`,
          path: ['rooms', i, 'floorKey'],
        });
      }
      if (room.area && !room.floorKey) {
        ctx.addIssue({
          code: 'custom',
          message: 'A room with a map area needs a floorKey',
          path: ['rooms', i, 'area'],
        });
      }
    });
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
