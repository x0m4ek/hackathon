import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  dayKey,
  formatDay,
  formatDuration,
  formatRange,
  formatTime,
  minutesLeft,
  progress,
} from '@/lib/format';

describe('formatting in the event time zone', () => {
  const originalTz = process.env.TZ;
  beforeAll(() => {
    process.env.TZ = 'America/New_York';
  });
  afterAll(() => {
    process.env.TZ = originalTz;
  });

  it('shows the event-local time regardless of the viewer time zone', () => {
    expect(formatTime('2027-05-12T09:00:00.000Z', 'Europe/Bratislava', 'en')).toBe('11:00');
  });

  it('formats a time range with an en dash', () => {
    expect(
      formatRange(
        '2027-05-12T09:00:00.000Z',
        '2027-05-12T10:30:00.000Z',
        'Europe/Bratislava',
        'sk',
      ),
    ).toBe('11:00 – 12:30');
  });

  it('formats the event day in the chosen language', () => {
    expect(formatDay('2027-05-12T07:00:00.000Z', 'Europe/Bratislava', 'en')).toBe(
      'Wednesday 12 May',
    );
  });
});

describe('minutesLeft', () => {
  it('rounds partial minutes up', () => {
    expect(minutesLeft('2027-05-12T10:00:00.000Z', new Date('2027-05-12T09:58:30.000Z'))).toBe(2);
  });

  it('never goes below zero', () => {
    expect(minutesLeft('2027-05-12T10:00:00.000Z', new Date('2027-05-12T10:05:00.000Z'))).toBe(0);
  });
});

describe('progress', () => {
  it('returns the elapsed share of a session between 0 and 1', () => {
    const start = '2027-05-12T09:00:00.000Z';
    const end = '2027-05-12T10:00:00.000Z';
    expect(progress(start, end, new Date('2027-05-12T09:15:00.000Z'))).toBe(0.25);
    expect(progress(start, end, new Date('2027-05-12T11:00:00.000Z'))).toBe(1);
  });
});

describe('dayKey', () => {
  it('uses the calendar day in the event time zone', () => {
    expect(dayKey('2026-11-28T23:30:00Z', 'Europe/Bratislava')).toBe('2026-11-29');
  });
});

describe('multi-day and long durations', () => {
  it('names both days and the length when a session ends on another day', () => {
    expect(
      formatRange('2026-11-28T11:00:00Z', '2026-11-29T11:00:00Z', 'Europe/Bratislava', 'en'),
    ).toBe('Sat 12:00 → Sun 12:00 · 24 h');
    expect(
      formatRange('2026-11-28T22:00:00Z', '2026-11-29T01:30:00Z', 'Europe/Bratislava', 'sk'),
    ).toBe('so 23:00 → ne 02:30 · 3 h 30 min');
  });

  it('writes long durations in hours and minutes', () => {
    expect(formatDuration(1256)).toBe('20 h 56 min');
    expect(formatDuration(120)).toBe('2 h');
    expect(formatDuration(45)).toBe('45 min');
  });
});
