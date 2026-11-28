import type { Room, Session } from '@eventloop/shared';
import { dayKey, minuteOfDay } from '@/lib/format';

export interface GridCell {
  session: Session;
  column: number;
  rowStart: number;
  rowSpan: number;
  /** Another non-cancelled session in the same room intersects this one. */
  overlaps: boolean;
}

export interface GridLayout {
  columns: Room[];
  startMinute: number;
  endMinute: number;
  slotMinutes: number;
  cells: GridCell[];
}

const DAY_END = 24 * 60;

/** Rooms × time grid for one event-local day; rows are `slotMinutes` long, starting at the first full hour. */
export function gridLayout(
  sessions: Session[],
  rooms: Room[],
  day: string,
  timeZone: string,
  slotMinutes = 15,
): GridLayout {
  const column = new Map(rooms.map((r, i) => [r.id, i]));
  const placed = sessions
    .filter((s) => column.has(s.roomId) && dayKey(s.startsAt, timeZone) === day)
    .map((s) => {
      const start = minuteOfDay(s.startsAt, timeZone);
      const sameDay = dayKey(s.endsAt, timeZone) === day;
      const end = sameDay
        ? Math.max(minuteOfDay(s.endsAt, timeZone), start + slotMinutes)
        : DAY_END;
      return { session: s, start, end };
    })
    .sort((a, b) => a.start - b.start || a.session.key.localeCompare(b.session.key));

  if (placed.length === 0)
    return { columns: rooms, startMinute: 9 * 60, endMinute: 17 * 60, slotMinutes, cells: [] };

  const startMinute = Math.floor(Math.min(...placed.map((p) => p.start)) / 60) * 60;
  const endMinute = Math.min(DAY_END, Math.ceil(Math.max(...placed.map((p) => p.end)) / 60) * 60);
  const active = placed.filter((p) => p.session.status !== 'cancelled');

  return {
    columns: rooms,
    startMinute,
    endMinute,
    slotMinutes,
    cells: placed.map(({ session, start, end }) => ({
      session,
      column: column.get(session.roomId)!,
      rowStart: Math.floor((start - startMinute) / slotMinutes),
      rowSpan: Math.max(1, Math.ceil((end - start) / slotMinutes)),
      overlaps:
        session.status !== 'cancelled' &&
        active.some(
          (o) =>
            o.session.id !== session.id &&
            o.session.roomId === session.roomId &&
            o.start < end &&
            start < o.end,
        ),
    })),
  };
}

/** Distinct event-local days that have sessions, in order. */
export function sessionDays(sessions: Session[], timeZone: string): string[] {
  return [...new Set(sessions.map((s) => dayKey(s.startsAt, timeZone)))].sort();
}
