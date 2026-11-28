import { describe, expect, it } from 'vitest';
import { EventConfigSchema } from '../../src/schemas/event-config.js';
import { MapAreaSchema } from '../../src/schemas/map.js';
import { CreateRoomInput } from '../../src/schemas/room.js';

const baseConfig = {
  slug: 'map-demo',
  name: { en: 'Map demo' },
  startsAt: '2026-11-28T09:00:00+01:00',
  endsAt: '2026-11-28T18:00:00+01:00',
  timezone: 'Europe/Bratislava',
  venueName: 'Library',
};

describe('MapAreaSchema', () => {
  it('accepts a rectangle inside the plan', () => {
    expect(MapAreaSchema.safeParse({ x: 0.1, y: 0.2, w: 0.3, h: 0.4 }).success).toBe(true);
  });

  it('rejects an empty rectangle', () => {
    expect(MapAreaSchema.safeParse({ x: 0.1, y: 0.1, w: 0, h: 0.2 }).success).toBe(false);
  });

  it('rejects a rectangle sticking out of the plan', () => {
    expect(MapAreaSchema.safeParse({ x: 0.8, y: 0.1, w: 0.3, h: 0.2 }).success).toBe(false);
  });
});

describe('rooms on the map', () => {
  it('defaults a new room to a plain room without a map position', () => {
    expect(CreateRoomInput.parse({ name: { en: 'Hall' } })).toMatchObject({
      zone: 'room',
      floorId: null,
      area: null,
    });
  });

  it('requires a floor for a room that has an area in the config', () => {
    const result = EventConfigSchema.safeParse({
      ...baseConfig,
      rooms: [{ key: 'hall', name: { en: 'Hall' }, area: { x: 0, y: 0, w: 0.5, h: 0.5 } }],
    });
    expect(result.error?.issues.map((i) => i.path)).toContainEqual(['rooms', 0, 'area']);
  });

  it('rejects an unknown floor key', () => {
    const result = EventConfigSchema.safeParse({
      ...baseConfig,
      rooms: [
        {
          key: 'hall',
          name: { en: 'Hall' },
          floorKey: 'roof',
          area: { x: 0, y: 0, w: 0.5, h: 0.5 },
        },
      ],
    });
    expect(result.error?.issues.map((i) => i.path)).toContainEqual(['rooms', 0, 'floorKey']);
  });

  it('accepts floors with zones', () => {
    const parsed = EventConfigSchema.parse({
      ...baseConfig,
      floors: [
        {
          key: 'ground',
          name: { en: 'Ground floor' },
          level: 0,
          planUrl: '/maps/ground.png',
          aspect: 1.6,
        },
      ],
      rooms: [
        {
          key: 'catering',
          name: { en: 'Catering' },
          zone: 'food',
          floorKey: 'ground',
          area: { x: 0.6, y: 0.1, w: 0.2, h: 0.3 },
        },
      ],
    });
    expect(parsed.rooms[0]).toMatchObject({ zone: 'food', floorKey: 'ground' });
  });
});
