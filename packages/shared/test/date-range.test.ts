import { describe, expect, it } from 'vitest';
import { bucketFor, previousRange, resolveDateRange } from '../src/date-range.js';

// Wednesday 2026-11-18 15:30 in Bratislava (UTC+1).
const NOW = new Date('2026-11-18T14:30:00Z');
const TZ = 'Europe/Bratislava';
const iso = (r: { from: Date | null; to: Date | null }) => [
  r.from?.toISOString(),
  r.to?.toISOString(),
];

describe('resolveDateRange', () => {
  it('all time has no bounds', () => {
    expect(iso(resolveDateRange({ preset: 'all', tz: TZ }, NOW))).toEqual([undefined, undefined]);
  });

  it('today and yesterday are local calendar days', () => {
    expect(iso(resolveDateRange({ preset: 'today', tz: TZ }, NOW))).toEqual([
      '2026-11-17T23:00:00.000Z',
      '2026-11-18T23:00:00.000Z',
    ]);
    expect(iso(resolveDateRange({ preset: 'yesterday', tz: TZ }, NOW))).toEqual([
      '2026-11-16T23:00:00.000Z',
      '2026-11-17T23:00:00.000Z',
    ]);
  });

  it('this week starts on Monday', () => {
    expect(iso(resolveDateRange({ preset: 'this-week', tz: TZ }, NOW))).toEqual([
      '2026-11-15T23:00:00.000Z',
      '2026-11-22T23:00:00.000Z',
    ]);
  });

  it('this month and last month are calendar months', () => {
    expect(iso(resolveDateRange({ preset: 'this-month', tz: TZ }, NOW))).toEqual([
      '2026-10-31T23:00:00.000Z',
      '2026-11-30T23:00:00.000Z',
    ]);
    expect(iso(resolveDateRange({ preset: 'last-month', tz: TZ }, NOW))).toEqual([
      '2026-09-30T22:00:00.000Z', // 1 Oct, still summer time (UTC+2)
      '2026-10-31T23:00:00.000Z',
    ]);
  });

  it('last 3 months is a rolling window ending tonight', () => {
    expect(iso(resolveDateRange({ preset: 'last-3-months', tz: TZ }, NOW))).toEqual([
      '2026-08-17T22:00:00.000Z',
      '2026-11-18T23:00:00.000Z',
    ]);
  });

  it('a custom range includes both end dates', () => {
    const range = resolveDateRange({ from: '2026-11-01', to: '2026-11-03', tz: 'UTC' }, NOW);
    expect(range.preset).toBe('custom');
    expect(iso(range)).toEqual(['2026-11-01T00:00:00.000Z', '2026-11-04T00:00:00.000Z']);
  });

  it('a custom range wins over a preset', () => {
    expect(
      resolveDateRange({ preset: 'today', from: '2026-01-01', to: '2026-01-01', tz: 'UTC' }, NOW)
        .preset,
    ).toBe('custom');
  });
});

describe('bucketFor', () => {
  const span = (days: number) => [new Date(0), new Date(days * 86_400_000)] as const;
  it('uses hours for a day or two, days up to a quarter, weeks beyond', () => {
    expect(bucketFor(...span(1))).toBe('hour');
    expect(bucketFor(...span(2))).toBe('hour');
    expect(bucketFor(...span(31))).toBe('day');
    expect(bucketFor(...span(93))).toBe('day');
    expect(bucketFor(...span(200))).toBe('week');
  });
});

describe('previousRange', () => {
  it('is the same length right before the range', () => {
    const prev = previousRange(new Date('2026-11-10T00:00:00Z'), new Date('2026-11-17T00:00:00Z'));
    expect(iso(prev)).toEqual(['2026-11-03T00:00:00.000Z', '2026-11-10T00:00:00.000Z']);
  });
});
