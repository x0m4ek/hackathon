import type { Floor, Room } from '@eventloop/shared';
import { describe, expect, it } from 'vitest';
import { ZONE_HEIGHT, zoneLayout } from '@/features/map/zone-layout';

const floor = (id: string, level: number, aspect: number): Floor => ({
  id,
  eventId: 'e',
  key: id,
  name: { en: id, sk: '' },
  level,
  planUrl: null,
  modelUrl: null,
  aspect,
});
const room = (id: string, extra: Partial<Room>): Room => ({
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
  ...extra,
});

describe('zoneLayout', () => {
  it('sizes each floor from the plan aspect ratio', () => {
    const layout = zoneLayout([floor('g', 0, 2)], []);
    expect(layout.floors[0]).toMatchObject({ y: 0, width: 20, depth: 10 });
  });

  it('places a zone from its normalized area, centered on the plan', () => {
    const layout = zoneLayout(
      [floor('g', 0, 2)],
      [room('r', { floorId: 'g', area: { x: 0, y: 0, w: 0.5, h: 0.5 } })],
    );
    const zone = layout.zones[0]!;
    expect(zone.center[0]).toBeCloseTo(-5);
    expect(zone.center[2]).toBeCloseTo(-2.5);
    expect(zone.size[0]).toBeCloseTo(10);
    expect(zone.size[2]).toBeCloseTo(5);
    expect(zone.size[1]).toBe(ZONE_HEIGHT.room);
    expect(zone.center[1]).toBeCloseTo(ZONE_HEIGHT.room / 2);
  });

  it('stacks floors by level', () => {
    const layout = zoneLayout([floor('up', 1, 2), floor('g', 0, 2)], []);
    expect(layout.floors.map((f) => [f.floor.id, f.y])).toEqual([
      ['g', 0],
      ['up', 3],
    ]);
  });

  it('skips rooms that are not placed on a known floor', () => {
    const layout = zoneLayout(
      [floor('g', 0, 2)],
      [room('a', {}), room('b', { floorId: 'missing', area: { x: 0, y: 0, w: 0.1, h: 0.1 } })],
    );
    expect(layout.zones).toEqual([]);
  });
});
