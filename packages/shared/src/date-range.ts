import { z } from 'zod';

export const DATE_PRESETS = [
  'all',
  'today',
  'yesterday',
  'this-week',
  'this-month',
  'last-month',
  'last-3-months',
] as const;
export const DatePresetSchema = z.enum(DATE_PRESETS);
export type DatePreset = z.infer<typeof DatePresetSchema>;

export type Bucket = 'hour' | 'day' | 'week';

export interface DateRangeInput {
  preset?: DatePreset;
  /** Custom range, `YYYY-MM-DD`, both days included; wins over `preset` when both ends are set. */
  from?: string;
  to?: string;
  /** IANA zone the calendar days are counted in. */
  tz: string;
}

/** `to` is exclusive; `null` bounds mean "all time". */
export interface ResolvedRange {
  preset: DatePreset | 'custom';
  from: Date | null;
  to: Date | null;
}

interface CalendarDay {
  y: number;
  m: number; // 1..12
  d: number;
}

const DAY_MS = 86_400_000;

function localDay(instant: Date, tz: string): CalendarDay & { weekday: number } {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      weekday: 'short',
    })
      .formatToParts(instant)
      .map((p) => [p.type, p.value]),
  );
  const weekday = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(parts.weekday!);
  return { y: Number(parts.year), m: Number(parts.month), d: Number(parts.day), weekday };
}

/** Milliseconds `tz` is ahead of UTC at `instant`. */
function offset(instant: number, tz: string): number {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      hourCycle: 'h23',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
    })
      .formatToParts(new Date(instant))
      .filter((x) => x.type !== 'literal')
      .map((x) => [x.type, Number(x.value)]),
  );
  return (
    Date.UTC(p.year!, p.month! - 1, p.day!, p.hour!, p.minute!, p.second!) -
    Math.floor(instant / 1000) * 1000
  );
}

/** The instant local midnight starts `day` in `tz` (Date.UTC normalizes overflowing days/months). */
function midnight({ y, m, d }: CalendarDay, tz: string): Date {
  const wall = Date.UTC(y, m - 1, d);
  let instant = wall - offset(wall, tz);
  instant = wall - offset(instant, tz); // correct once across a DST switch
  return new Date(instant);
}

const parseDay = (value: string): CalendarDay => {
  const [y, m, d] = value.split('-').map(Number);
  return { y: y!, m: m!, d: d! };
};

export function resolveDateRange(input: DateRangeInput, now: Date): ResolvedRange {
  const { tz } = input;
  if (input.from && input.to) {
    const to = parseDay(input.to);
    return {
      preset: 'custom',
      from: midnight(parseDay(input.from), tz),
      to: midnight({ ...to, d: to.d + 1 }, tz),
    };
  }
  const preset = input.preset ?? 'all';
  const { y, m, d, weekday } = localDay(now, tz);
  const day = (offsetDays: number) => midnight({ y, m, d: d + offsetDays }, tz);
  const range = (from: Date | null, to: Date | null): ResolvedRange => ({ preset, from, to });
  switch (preset) {
    case 'all':
      return range(null, null);
    case 'today':
      return range(day(0), day(1));
    case 'yesterday':
      return range(day(-1), day(0));
    case 'this-week':
      return range(day(-weekday), day(7 - weekday));
    case 'this-month':
      return range(midnight({ y, m, d: 1 }, tz), midnight({ y, m: m + 1, d: 1 }, tz));
    case 'last-month':
      return range(midnight({ y, m: m - 1, d: 1 }, tz), midnight({ y, m, d: 1 }, tz));
    case 'last-3-months':
      return range(midnight({ y, m: m - 3, d }, tz), day(1));
  }
}

/** Chart granularity that keeps a series readable: hours for a day or two, days up to a quarter, then weeks. */
export function bucketFor(from: Date, to: Date): Bucket {
  const days = (to.getTime() - from.getTime()) / DAY_MS;
  if (days <= 2) return 'hour';
  if (days <= 93) return 'day';
  return 'week';
}

/** The period of the same length right before `[from, to)`, for "vs previous period" deltas. */
export function previousRange(from: Date, to: Date): { from: Date; to: Date } {
  return { from: new Date(2 * from.getTime() - to.getTime()), to: from };
}
