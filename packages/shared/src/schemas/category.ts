import { z } from 'zod';
import { LocalizedTextSchema } from '../i18n.js';
import { IdSchema, SlugSchema, partialUpdate } from './common.js';

/** Icons an organizer can pick for a category (lucide-react names, rendered by the web app). */
export const CATEGORY_ICONS = [
  'sparkles',
  'code',
  'mic',
  'wrench',
  'coffee',
  'party-popper',
  'graduation-cap',
  'briefcase',
  'music',
  'trophy',
  'heart',
  'globe',
] as const;
export const CategoryIconSchema = z.enum(CATEGORY_ICONS);
export type CategoryIcon = z.infer<typeof CategoryIconSchema>;

/** Global event category for the public directory (e.g. Hackathons, Conferences). */
export const CategorySchema = z.object({
  id: IdSchema,
  slug: SlugSchema,
  name: LocalizedTextSchema,
  icon: CategoryIconSchema,
  sortOrder: z.number().int(),
});
export type Category = z.infer<typeof CategorySchema>;

const CategoryFields = z.object({
  slug: SlugSchema,
  name: LocalizedTextSchema,
  icon: CategoryIconSchema.default('sparkles'),
  sortOrder: z.number().int().min(0).max(10_000).default(0),
});
export const CreateCategoryInput = CategoryFields;
export type CreateCategoryInput = z.infer<typeof CreateCategoryInput>;
export const UpdateCategoryInput = partialUpdate(CategoryFields);
export type UpdateCategoryInput = z.infer<typeof UpdateCategoryInput>;
