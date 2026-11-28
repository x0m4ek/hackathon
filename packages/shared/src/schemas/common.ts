import { z } from 'zod';

export const IdSchema = z.uuid();
export const IsoDateTimeSchema = z.iso.datetime({ offset: true });
export const SlugSchema = z
  .string()
  .max(80)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, digits and dashes');

/**
 * Where an uploaded or linked image lives: an absolute http(s) URL (R2 public bucket, CDN, any host)
 * or a path served by this API (`/assets/<id>`, used when R2 is not configured).
 */
export const ImageUrlSchema = z
  .string()
  .trim()
  .max(2048)
  .refine(
    (v) => /^https?:\/\//.test(v) || v.startsWith('/assets/'),
    'Upload an image or paste an http(s) link',
  );
/** Optional image field for create/update bodies: '' and null both mean "no image". */
export const OptionalImageUrlSchema = ImageUrlSchema.or(z.literal(''))
  .nullish()
  .transform((v) => v || null);

export const TimeZoneSchema = z.string().refine(isValidTimeZone, 'Unknown IANA time zone');

function isValidTimeZone(timeZone: string): boolean {
  try {
    new Intl.DateTimeFormat('en', { timeZone });
    return true;
  } catch {
    return false;
  }
}

interface TimeRange {
  startsAt?: string | undefined;
  endsAt?: string | undefined;
}

/** Adds an `endsAt` issue when both times are present and the range is empty or reversed. */
export function refineTimeRange(message: string) {
  return (value: TimeRange, ctx: z.RefinementCtx): void => {
    if (value.startsAt && value.endsAt && Date.parse(value.endsAt) <= Date.parse(value.startsAt)) {
      ctx.addIssue({ code: 'custom', message, path: ['endsAt'] });
    }
  };
}

/**
 * `.partial()` for PATCH bodies. Zod 4 applies `.default()` even to omitted optional fields, which would
 * silently overwrite stored values (e.g. clear a session's speakers when only its time changes).
 * This strips top-level defaults so an omitted field stays omitted; defaults inside a sent field still apply.
 */
export function partialUpdate<Shape extends z.ZodRawShape>(object: z.ZodObject<Shape>) {
  const shape = Object.fromEntries(
    Object.entries(object.shape).map(([key, field]) => [
      key,
      (field instanceof z.ZodDefault
        ? (field.unwrap() as z.ZodType)
        : (field as z.ZodType)
      ).optional(),
    ]),
  );
  return z.object(shape) as unknown as ReturnType<z.ZodObject<Shape>['partial']>;
}
