import { toZonedInput } from './zoned-time';
import type { Locale } from '@eventloop/shared';

const INTL_LOCALE: Record<Locale, string> = { en: 'en-GB', sk: 'sk-SK' };
const cache = new Map<string, Intl.DateTimeFormat>();

function formatter(
  locale: Locale,
  timeZone: string,
  options: Intl.DateTimeFormatOptions,
): Intl.DateTimeFormat {
  const key = `${locale}|${timeZone}|${JSON.stringify(options)}`;
  let fmt = cache.get(key);
  if (!fmt) {
    fmt = new Intl.DateTimeFormat(INTL_LOCALE[locale], { timeZone, ...options });
    cache.set(key, fmt);
  }
  return fmt;
}

/** "11:00" in the event's time zone (never the viewer's). */
export function formatTime(iso: string, timeZone: string, locale: Locale): string {
  return formatter(locale, timeZone, {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(new Date(iso));
}

/** "11:00 – 12:30"; when the end falls on another day: "12:00 – Sun 12:00". */
export function formatRange(
  startIso: string,
  endIso: string,
  timeZone: string,
  locale: Locale,
): string {
  const start = formatTime(startIso, timeZone, locale);
  const end = formatTime(endIso, timeZone, locale);
  if (dayKey(startIso, timeZone) === dayKey(endIso, timeZone)) return `${start} – ${end}`;
  // Overnight blocks spell out both days and the length: "Sat 12:00 → Sun 12:00 · 24 h".
  const weekday = (iso: string) =>
    formatter(locale, timeZone, { weekday: 'short' }).format(new Date(iso)).replace(/\.$/, '');
  const minutes = Math.round((Date.parse(endIso) - Date.parse(startIso)) / 60_000);
  return `${weekday(startIso)} ${start} → ${weekday(endIso)} ${end} · ${formatDuration(minutes)}`;
}

/** "Wednesday, 12 May" in the event's time zone. */
export function formatDay(iso: string, timeZone: string, locale: Locale): string {
  return formatter(locale, timeZone, { weekday: 'long', day: 'numeric', month: 'long' }).format(
    new Date(iso),
  );
}

export function minutesLeft(endIso: string, now: Date): number {
  return Math.max(0, Math.ceil((Date.parse(endIso) - now.getTime()) / 60_000));
}

export function minutesUntil(startIso: string, now: Date): number {
  return minutesLeft(startIso, now);
}

/** Elapsed share of a session, clamped to [0, 1]. */
export function progress(startIso: string, endIso: string, now: Date): number {
  const start = Date.parse(startIso);
  const span = Date.parse(endIso) - start;
  if (span <= 0) return 1;
  return Math.min(1, Math.max(0, (now.getTime() - start) / span));
}

/** `YYYY-MM-DD` of the instant in the event time zone. */
export function dayKey(iso: string, timeZone: string): string {
  return toZonedInput(iso, timeZone).slice(0, 10);
}

/** Minutes since midnight of the instant in the event time zone. */
export function minuteOfDay(iso: string, timeZone: string): number {
  const [hh, mm] = toZonedInput(iso, timeZone).slice(11).split(':').map(Number);
  return hh! * 60 + mm!;
}

/** "45 min", "2 h", "20 h 56 min". */
export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}
