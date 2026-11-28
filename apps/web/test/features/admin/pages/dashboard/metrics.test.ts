import { describe, expect, it } from 'vitest';
import { capacityStatus, cumulative, heatmapGrid } from '@/features/admin/pages/dashboard/metrics';

describe('cumulative', () => {
  it('turns per-bucket counts into running totals', () => {
    const series = [
      { t: 'a', attendees: 2, stars: 1 },
      { t: 'b', attendees: 0, stars: 3 },
      { t: 'c', attendees: 5, stars: 0 },
    ];
    expect(cumulative(series).map((p) => [p.attendees, p.stars])).toEqual([
      [2, 1],
      [2, 4],
      [7, 4],
    ]);
  });
});

describe('capacityStatus', () => {
  it('flags sessions saved by more people than there are seats', () => {
    expect(capacityStatus(130, 120)).toBe('over');
    expect(capacityStatus(120, 120)).toBe('over');
    expect(capacityStatus(100, 120)).toBe('filling');
    expect(capacityStatus(40, 120)).toBe('ok');
  });
});

describe('heatmapGrid', () => {
  it('lays sparse cells out as 7 weekdays × 24 hours', () => {
    const grid = heatmapGrid([
      { weekday: 0, hour: 9, count: 4 },
      { weekday: 6, hour: 23, count: 1 },
    ]);
    expect(grid.rows).toHaveLength(7);
    expect(grid.rows[0]).toHaveLength(24);
    expect(grid.rows[0]![9]).toBe(4);
    expect(grid.rows[6]![23]).toBe(1);
    expect(grid.max).toBe(4);
    expect(grid.peak).toEqual({ weekday: 0, hour: 9, count: 4 });
  });

  it('has no peak when empty', () => {
    expect(heatmapGrid([]).peak).toBeNull();
  });
});
