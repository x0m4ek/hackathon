import { describe, expect, it } from 'vitest';
import type { Session } from './schemas/session.js';
import { effectiveNow, nowNext } from './time.js';

const day = '2027-05-12';
function session(
  key: string,
  start: string,
  end: string,
  status: Session['status'] = 'scheduled',
): Session {
  return {
    id: key,
    eventId: 'e1',
    key,
    roomId: 'r1',
    title: { en: key, sk: '' },
    description: { en: '', sk: '' },
    kind: 'talk',
    track: null,
    status,
    startsAt: `${day}T${start}:00.000Z`,
    endsAt: `${day}T${end}:00.000Z`,
    speakerIds: [],
    coverUrl: null,
    updatedAt: `${day}T00:00:00.000Z`,
  };
}
const at = (time: string) => new Date(`${day}T${time}:00.000Z`);
const keys = (list: Session[]) => list.map((s) => s.key);

const main = session('main', '09:00', '11:00');
const b1 = session('breakout-1', '11:00', '12:00');
const b2 = session('breakout-2', '11:00', '12:00');
const lunch = session('lunch', '12:00', '13:00');
const all = [lunch, b2, main, b1];

describe('nowNext', () => {
  it('returns the running session and all parallel sessions that start next', () => {
    const result = nowNext(all, at('10:30'));
    expect(keys(result.now)).toEqual(['main']);
    expect(keys(result.next).sort()).toEqual(['breakout-1', 'breakout-2']);
  });

  it('treats a session as running from its start and finished at its end', () => {
    const result = nowNext(all, at('11:00'));
    expect(keys(result.now).sort()).toEqual(['breakout-1', 'breakout-2']);
    expect(keys(result.next)).toEqual(['lunch']);
  });

  it('ignores cancelled sessions', () => {
    const result = nowNext(
      [main, b1, session('breakout-2', '11:00', '12:00', 'cancelled'), lunch],
      at('10:30'),
    );
    expect(keys(result.next)).toEqual(['breakout-1']);
  });

  it('returns nothing after the last session', () => {
    expect(nowNext(all, at('14:00'))).toEqual({ now: [], next: [] });
  });
});

describe('effectiveNow', () => {
  it('keeps simulated time ticking from the moment it was set', () => {
    const now = effectiveNow(
      { simulatedNow: '2027-05-12T09:00:00.000Z', simulatedSetAt: '2026-11-29T13:00:00.000Z' },
      new Date('2026-11-29T13:05:00.000Z'),
    );
    expect(now.toISOString()).toBe('2027-05-12T09:05:00.000Z');
  });

  it('returns real time when no simulated time is set', () => {
    const real = new Date('2026-11-29T13:05:00.000Z');
    expect(effectiveNow({ simulatedNow: null, simulatedSetAt: null }, real)).toEqual(real);
  });
});
