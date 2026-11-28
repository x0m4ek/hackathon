import { z } from 'zod';
import { LocalizedTextSchema, OptionalLocalizedTextSchema } from '../i18n.js';
import {
  IdSchema,
  IsoDateTimeSchema,
  refineTimeRange,
  partialUpdate,
  OptionalImageUrlSchema,
} from './common.js';

export const SESSION_KINDS = ['keynote', 'talk', 'breakout', 'break', 'networking'] as const;
export const SessionKindSchema = z.enum(SESSION_KINDS);
export type SessionKind = z.infer<typeof SessionKindSchema>;

export const SESSION_STATUSES = ['scheduled', 'cancelled'] as const;
export const SessionStatusSchema = z.enum(SESSION_STATUSES);
export type SessionStatus = z.infer<typeof SessionStatusSchema>;

export const SessionSchema = z.object({
  id: IdSchema,
  eventId: IdSchema,
  key: z.string(),
  roomId: IdSchema,
  title: LocalizedTextSchema,
  description: OptionalLocalizedTextSchema,
  kind: SessionKindSchema,
  track: z.string().nullable(),
  status: SessionStatusSchema,
  startsAt: IsoDateTimeSchema,
  endsAt: IsoDateTimeSchema,
  speakerIds: z.array(IdSchema),
  /** Card/cover photo; null = the web app picks a stock photo from the title and kind. */
  coverUrl: z.string().nullable(),
  updatedAt: IsoDateTimeSchema,
});
export type Session = z.infer<typeof SessionSchema>;

const SessionFields = z.object({
  roomId: IdSchema,
  title: LocalizedTextSchema,
  description: OptionalLocalizedTextSchema,
  kind: SessionKindSchema,
  track: z
    .string()
    .trim()
    .nullish()
    .transform((v) => v || null),
  startsAt: IsoDateTimeSchema,
  endsAt: IsoDateTimeSchema,
  speakerIds: z.array(IdSchema).default([]),
  coverUrl: OptionalImageUrlSchema,
});

export const SESSION_RANGE_MESSAGE = 'Session must end after it starts';
export const CreateSessionInput = SessionFields.superRefine(refineTimeRange(SESSION_RANGE_MESSAGE));
export type CreateSessionInput = z.infer<typeof CreateSessionInput>;
export const UpdateSessionInput = partialUpdate(SessionFields).superRefine(
  refineTimeRange(SESSION_RANGE_MESSAGE),
);
export type UpdateSessionInput = z.infer<typeof UpdateSessionInput>;
