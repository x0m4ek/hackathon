import { describe, expect, it } from 'vitest';
import { findClashes } from './clashes';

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
});
