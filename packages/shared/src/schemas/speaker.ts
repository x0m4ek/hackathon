import { z } from 'zod';
import { OptionalLocalizedTextSchema } from '../i18n.js';
import { IdSchema, partialUpdate } from './common.js';

export const SpeakerSchema = z.object({
  id: IdSchema,
  eventId: IdSchema,
  key: z.string(),
  name: z.string(),
  title: OptionalLocalizedTextSchema,
  company: z.string().nullable(),
  bio: OptionalLocalizedTextSchema,
  photoUrl: z.string().nullable(),
});
export type Speaker = z.infer<typeof SpeakerSchema>;

export const CreateSpeakerInput = z.object({
  name: z.string().trim().min(1),
  title: OptionalLocalizedTextSchema,
  company: z
    .string()
    .trim()
    .nullish()
    .transform((v) => v || null),
  bio: OptionalLocalizedTextSchema,
  photoUrl: z
    .url()
    .nullish()
    .transform((v) => v || null),
});
export type CreateSpeakerInput = z.infer<typeof CreateSpeakerInput>;
export const UpdateSpeakerInput = partialUpdate(CreateSpeakerInput);
export type UpdateSpeakerInput = z.infer<typeof UpdateSpeakerInput>;
