import type { Room, Session } from '@eventloop/shared';
import { describe, expect, it } from 'vitest';
import { gridLayout } from '@/features/admin/pages/sessions/grid-layout';

const TZ = 'Europe/Bratislava'; // +02:00 in May
const room = (id: string): Room => ({
  id,
  eventId: 'e',
  key: id,
  name: { en: id, sk: '' },
  building: null,
  floor: null,
  capacity: null,
  zone: 'room',
  floorId: null,
  area: null,
});
const session = (
  id: string,
  roomId: string,
  start: string,
  end: string,
  status: Session['status'] = 'scheduled',
  day = '2027-05-12',
): Session => ({
  id,
  eventId: 'e',
  key: id,
  roomId,
  title: { en: id, sk: '' },
  description: { en: '', sk: '' },
  kind: 'talk',
  track: null,
  status,
  startsAt: new Date(`${day}T${start}:00+02:00`).toISOString(),
  endsAt: new Date(`${day}T${end}:00+02:00`).toISOString(),
  speakerIds: [],
  coverUrl: null,
  updatedAt: '2027-01-01T00:00:00.000Z',
});
const rooms = [room('A'), room('B')];

describe('gridLayout', () => {
  it('places sessions in 15-minute rows from the first full hour', () => {
    const layout = gridLayout(
      [session('k', 'A', '09:00', '11:00'), session('b', 'A', '11:00', '12:00')],
      rooms,
      '2027-05-12',
      TZ,
    );
    expect(layout.startMinute).toBe(9 * 60);
    expect(layout.endMinute).toBe(12 * 60);
    expect(layout.cells.map((c) => [c.session.id, c.column, c.rowStart, c.rowSpan])).toEqual([
      ['k', 0, 0, 8],
      ['b', 0, 8, 4],
    ]);
  });

  it('flags overlapping sessions in the same room', () => {
    const layout = gridLayout(
      [
        session('x', 'A', '11:00', '12:00'),
        session('y', 'A', '11:30', '12:30'),
        session('z', 'B', '11:00', '12:00'),
      ],
      rooms,
      '2027-05-12',
      TZ,
    );
    const overlaps = Object.fromEntries(layout.cells.map((c) => [c.session.id, c.overlaps]));
    expect(overlaps).toEqual({ x: true, y: true, z: false });
  });

  it('never counts a cancelled session as an overlap', () => {
    const layout = gridLayout(
      [session('x', 'A', '11:00', '12:00'), session('c', 'A', '11:30', '12:30', 'cancelled')],
      rooms,
      '2027-05-12',
      TZ,
    );
    expect(layout.cells.every((c) => !c.overlaps)).toBe(true);
  });

  it('keeps only the chosen day', () => {
    const layout = gridLayout(
      [
        session('d1', 'A', '09:00', '10:00'),
        session('d2', 'A', '09:00', '10:00', 'scheduled', '2027-05-13'),
      ],
      rooms,
      '2027-05-13',
      TZ,
    );
    expect(layout.cells.map((c) => c.session.id)).toEqual(['d2']);
  });
});
