import { z } from 'zod';
import { LocalizedTextSchema } from '../i18n.js';
import { IdSchema, partialUpdate } from './common.js';
import { MapAreaSchema, ZoneKindSchema } from './map.js';

export const RoomSchema = z.object({
  id: IdSchema,
  eventId: IdSchema,
  key: z.string(),
  name: LocalizedTextSchema,
  building: z.string().nullable(),
  floor: z.string().nullable(),
  capacity: z.number().int().nullable(),
  zone: ZoneKindSchema,
  floorId: IdSchema.nullable(),
  area: MapAreaSchema.nullable(),
});
export type Room = z.infer<typeof RoomSchema>;

export const CreateRoomInput = z.object({
  name: LocalizedTextSchema,
  building: z
    .string()
    .trim()
    .nullish()
    .transform((v) => v || null),
  floor: z
    .string()
    .trim()
    .nullish()
    .transform((v) => v || null),
  capacity: z
    .number()
    .int()
    .positive()
    .nullish()
    .transform((v) => v ?? null),
  zone: ZoneKindSchema.default('room'),
  floorId: IdSchema.nullish().transform((v) => v ?? null),
  area: MapAreaSchema.nullish().transform((v) => v ?? null),
});
export type CreateRoomInput = z.infer<typeof CreateRoomInput>;
export const UpdateRoomInput = partialUpdate(CreateRoomInput);
export type UpdateRoomInput = z.infer<typeof UpdateRoomInput>;
