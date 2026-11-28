import { z } from 'zod';
import { LocalizedTextSchema } from '../i18n.js';
import { IdSchema, SlugSchema, partialUpdate } from './common.js';

export const ZONE_KINDS = ['stage', 'room', 'food', 'registration', 'lounge', 'other'] as const;
export const ZoneKindSchema = z.enum(ZONE_KINDS);
export type ZoneKind = z.infer<typeof ZoneKindSchema>;

const EPSILON = 1e-6;
const unit = z.number().min(0).max(1);

/** Rectangle on a floor plan in normalized coordinates (0..1 of the plan's width and height). */
export const MapAreaSchema = z
  .object({ x: unit, y: unit, w: unit.positive(), h: unit.positive() })
  .refine(
    (a) => a.x + a.w <= 1 + EPSILON && a.y + a.h <= 1 + EPSILON,
    'The area must stay inside the plan',
  );
export type MapArea = z.infer<typeof MapAreaSchema>;

export const FloorSchema = z.object({
  id: IdSchema,
  eventId: IdSchema,
  key: z.string(),
  name: LocalizedTextSchema,
  level: z.number().int(),
  planUrl: z.string().nullable(),
  /** Optional GLB model of the floor; when set the public map renders it instead of plan + blocks. */
  modelUrl: z.string().nullable(),
  /** Plan image width / height. */
  aspect: z.number().positive(),
});
export type Floor = z.infer<typeof FloorSchema>;

const FloorFields = z.object({
  name: LocalizedTextSchema,
  level: z.number().int().min(-5).max(50).default(0),
  planUrl: z
    .string()
    .trim()
    .min(1)
    .nullish()
    .transform((v) => v ?? null),
  modelUrl: z
    .string()
    .trim()
    .min(1)
    .nullish()
    .transform((v) => v ?? null),
  aspect: z.number().positive().max(20).default(1.5),
});
export const CreateFloorInput = FloorFields;
export type CreateFloorInput = z.infer<typeof CreateFloorInput>;
export const UpdateFloorInput = partialUpdate(FloorFields);
export type UpdateFloorInput = z.infer<typeof UpdateFloorInput>;

export const FloorConfigSchema = FloorFields.extend({ key: SlugSchema });

export const ALLOWED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp'] as const;
export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
export const MODEL_MIME = 'model/gltf-binary';
export const MAX_MODEL_BYTES = 25 * 1024 * 1024;
export const UploadAssetInput = z.object({ mime: z.string(), data: z.string().min(1) });
export type UploadAssetInput = z.infer<typeof UploadAssetInput>;
export const UploadAssetResult = z.object({ id: IdSchema, url: z.string() });
export type UploadAssetResult = z.infer<typeof UploadAssetResult>;
