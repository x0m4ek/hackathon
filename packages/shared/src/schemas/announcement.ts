import { z } from 'zod';
import { LocalizedTextSchema } from '../i18n.js';
import { IdSchema, IsoDateTimeSchema } from './common.js';

export const AnnouncementLevelSchema = z.enum(['info', 'warning']);
export type AnnouncementLevel = z.infer<typeof AnnouncementLevelSchema>;

export const AnnouncementSchema = z.object({
  id: IdSchema,
  eventId: IdSchema,
  message: LocalizedTextSchema,
  level: AnnouncementLevelSchema,
  /** The session it is about; null = the whole event. */
  sessionId: IdSchema.nullable(),
  createdAt: IsoDateTimeSchema,
});
export type Announcement = z.infer<typeof AnnouncementSchema>;

export const CreateAnnouncementInput = z.object({
  message: LocalizedTextSchema,
  level: AnnouncementLevelSchema.default('info'),
  /** About one session of this event; omitted or null = the whole event. */
  sessionId: IdSchema.nullish().transform((v) => v ?? null),
  /** Also email it to everyone who saved the event or checked in (in the background). */
  email: z.boolean().default(false),
});
export type CreateAnnouncementInput = z.infer<typeof CreateAnnouncementInput>;
