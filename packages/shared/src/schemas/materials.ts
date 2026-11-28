import { z } from 'zod';
import { IdSchema, ImageUrlSchema, IsoDateTimeSchema } from './common.js';

/**
 * Event materials (challenge pillar 03): slides / files and links per session, and a photo
 * gallery per event. Files go through the same asset upload (R2 or Postgres) as images.
 */

export const PDF_MIME = 'application/pdf';
export const MAX_PDF_BYTES = 20 * 1024 * 1024;

export const MATERIAL_KINDS = ['file', 'link'] as const;
export const MaterialKindSchema = z.enum(MATERIAL_KINDS);
export type MaterialKind = z.infer<typeof MaterialKindSchema>;

/** Absolute http(s) URL (a link, or a file in R2) or `/assets/<id>` (file stored in Postgres). */
const MaterialUrlSchema = ImageUrlSchema;

export const MaterialSchema = z.object({
  id: IdSchema,
  sessionId: IdSchema,
  kind: MaterialKindSchema,
  /** e.g. "Slides", "Recording", "Workshop repo". */
  title: z.string(),
  url: z.string(),
  /** For files: the uploaded type (PDF or image). Null for links. */
  mime: z.string().nullable(),
  sizeBytes: z.number().int().nullable(),
  sortOrder: z.number().int(),
  createdAt: IsoDateTimeSchema,
});
export type Material = z.infer<typeof MaterialSchema>;

export const CreateMaterialInput = z.object({
  kind: MaterialKindSchema,
  title: z.string().trim().min(1, 'Give it a title').max(120),
  url: MaterialUrlSchema,
  mime: z.string().max(100).nullable().default(null),
  sizeBytes: z.number().int().nonnegative().nullable().default(null),
});
export type CreateMaterialInput = z.input<typeof CreateMaterialInput>;

export const UpdateMaterialInput = z
  .object({
    title: z.string().trim().min(1).max(120),
    sortOrder: z.number().int(),
  })
  .partial();
export type UpdateMaterialInput = z.infer<typeof UpdateMaterialInput>;

export const EventPhotoSchema = z.object({
  id: IdSchema,
  eventId: IdSchema,
  url: z.string(),
  caption: z.string().nullable(),
  sortOrder: z.number().int(),
  createdAt: IsoDateTimeSchema,
});
export type EventPhoto = z.infer<typeof EventPhotoSchema>;

/** Several photos at once (drag a folder in); appended after the existing ones. */
export const AddPhotosInput = z.object({
  photos: z
    .array(
      z.object({
        url: ImageUrlSchema,
        caption: z.string().trim().max(200).nullable().default(null),
      }),
    )
    .min(1)
    .max(100),
});
export type AddPhotosInput = z.input<typeof AddPhotosInput>;

export const UpdatePhotoInput = z
  .object({
    caption: z.string().trim().max(200).nullable(),
    sortOrder: z.number().int(),
  })
  .partial();
export type UpdatePhotoInput = z.infer<typeof UpdatePhotoInput>;
