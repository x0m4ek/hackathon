import { describe, expect, it } from 'vitest';
import { findClashes } from '@/features/schedule/clashes';

const s = (id: string, start: string, end: string) => ({
  id,
  startsAt: `2026-11-28T${start}:00Z`,
  endsAt: `2026-11-28T${end}:00Z`,
});

describe('findClashes', () => {
  it('finds overlapping pairs and ignores back-to-back sessions', () => {
    const a = s('a', '09:00', '10:00');
    const b = s('b', '09:30', '10:30');
    const c = s('c', '10:30', '11:00');
    expect(findClashes([c, b, a]).map(([x, y]) => x.id + y.id)).toEqual(['ab']);
  });

  it('ignores long background blocks like a 24 h hacking slot', () => {
    const hacking = { id: 'h', startsAt: '2026-11-28T11:00:00Z', endsAt: '2026-11-29T11:00:00Z' };
    const breakfast = s('b', '06:00', '07:00');
    expect(
      findClashes([
        hacking,
        { ...breakfast, startsAt: '2026-11-29T06:00:00Z', endsAt: '2026-11-29T07:00:00Z' },
      ]),
    ).toEqual([]);
  });
});
