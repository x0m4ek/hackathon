import { describe, expect, it } from 'vitest';
import { EventConfigSchema } from '../../src/schemas/event-config.js';

function config() {
  return {
    slug: 'tech-forward-2027',
    name: { en: 'TECH FORWARD', sk: 'TECH FORWARD' },
    startsAt: '2027-05-12T09:00:00+02:00',
    endsAt: '2027-05-12T17:00:00+02:00',
    timezone: 'Europe/Bratislava',
    venueName: 'TUKE',
    rooms: [
      { key: 'congress-hall', name: { en: 'Congress Hall' } },
      { key: 'g-0-31', name: { en: 'G.0.31' } },
    ],
    speakers: [{ key: 'jane', name: 'Jane Doe' }],
    sessions: [
      {
        key: 'breakout-1',
        roomKey: 'congress-hall',
        speakerKeys: ['jane'],
        title: { en: 'Breakout room session 1' },
        kind: 'breakout',
        startsAt: '2027-05-12T11:00:00+02:00',
        endsAt: '2027-05-12T12:00:00+02:00',
      },
    ],
  };
}

describe('EventConfigSchema', () => {
  it('accepts a valid event config', () => {
    const parsed = EventConfigSchema.parse(config());
    expect(parsed.sessions[0]?.speakerKeys).toEqual(['jane']);
    expect(parsed.defaultLocale).toBe('en');
  });

  it('points at the session whose room key does not exist', () => {
    const bad = config();
    bad.sessions[0]!.roomKey = 'nowhere';
    const result = EventConfigSchema.safeParse(bad);
    expect(result.success).toBe(false);
    expect(result.error?.issues.map((i) => i.path)).toContainEqual(['sessions', 0, 'roomKey']);
  });

  it('points at an unknown speaker key', () => {
    const bad = config();
    bad.sessions[0]!.speakerKeys = ['ghost'];
    const result = EventConfigSchema.safeParse(bad);
    expect(result.error?.issues.map((i) => i.path)).toContainEqual([
      'sessions',
      0,
      'speakerKeys',
      0,
    ]);
  });

  it('rejects duplicate room keys', () => {
    const bad = config();
    bad.rooms[1]!.key = 'congress-hall';
    const result = EventConfigSchema.safeParse(bad);
    expect(result.error?.issues.map((i) => i.path)).toContainEqual(['rooms', 1, 'key']);
  });

  it('rejects an unknown timezone', () => {
    expect(EventConfigSchema.safeParse({ ...config(), timezone: 'Mars/Olympus' }).success).toBe(
      false,
    );
  });
});
