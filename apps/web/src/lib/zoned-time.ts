/** Converts between instants and `<input type="datetime-local">` values expressed in a given IANA time zone. */

const partsFormatter = new Map<string, Intl.DateTimeFormat>();

function wallClockParts(date: Date, timeZone: string): Record<string, number> {
  let fmt = partsFormatter.get(timeZone);
  if (!fmt) {
    fmt = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    partsFormatter.set(timeZone, fmt);
  }
  return Object.fromEntries(
    fmt
      .formatToParts(date)
      .filter((p) => p.type !== 'literal')
      .map((p) => [p.type, Number(p.value)]),
  );
}

/** Milliseconds the zone is ahead of UTC at `date`. */
function zoneOffset(date: Date, timeZone: string): number {
  const p = wallClockParts(date, timeZone);
  const asUtc = Date.UTC(p.year!, p.month! - 1, p.day!, p.hour!, p.minute!, p.second!);
  return asUtc - Math.floor(date.getTime() / 1000) * 1000;
}

const pad = (n: number) => String(n).padStart(2, '0');

export function toZonedInput(iso: string, timeZone: string): string {
  const p = wallClockParts(new Date(iso), timeZone);
  return `${p.year}-${pad(p.month!)}-${pad(p.day!)}T${pad(p.hour!)}:${pad(p.minute!)}`;
}

export function fromZonedInput(value: string, timeZone: string): string {
  const [date, time = '00:00'] = value.split('T');
  const [y, m, d] = date!.split('-').map(Number);
  const [hh, mm] = time.split(':').map(Number);
  const wallAsUtc = Date.UTC(y!, m! - 1, d!, hh!, mm!);
  // First guess with the offset at that wall time, then correct once for DST transitions.
  let instant = wallAsUtc - zoneOffset(new Date(wallAsUtc), timeZone);
  instant = wallAsUtc - zoneOffset(new Date(instant), timeZone);
  return new Date(instant).toISOString();
}
