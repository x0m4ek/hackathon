import { z } from 'zod';

export const IdSchema = z.uuid();
export const IsoDateTimeSchema = z.iso.datetime({ offset: true });
export const SlugSchema = z
  .string()
  .max(80)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, digits and dashes');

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
