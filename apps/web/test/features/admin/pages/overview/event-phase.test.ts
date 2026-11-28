import { describe, expect, it } from 'vitest';
import { eventPhase } from '@/features/admin/pages/overview/event-phase';

const start = '2026-11-28T12:00:00Z';
const end = '2026-11-29T12:00:00Z';
const at = (iso: string) => new Date(iso);

describe('eventPhase', () => {
  it('counts down before the start', () => {
    expect(eventPhase(start, end, at('2026-11-28T09:30:00Z'))).toEqual({
      phase: 'upcoming',
      progress: 0,
      minutes: 150,
    });
  });

  it('reports elapsed share and minutes left while live', () => {
    expect(eventPhase(start, end, at('2026-11-28T18:00:00Z'))).toEqual({
      phase: 'live',
      progress: 0.25,
      minutes: 18 * 60,
    });
  });

  it('is complete after the end', () => {
    expect(eventPhase(start, end, at('2026-11-30T00:00:00Z'))).toEqual({
      phase: 'ended',
      progress: 1,
      minutes: 0,
    });
  });
});
