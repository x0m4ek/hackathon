export interface EventPhase {
  phase: 'upcoming' | 'live' | 'ended';
  /** Elapsed share of the event, 0..1. */
  progress: number;
  /** Minutes until the start (upcoming) or until the end (live); 0 once ended. */
  minutes: number;
}

export function eventPhase(startIso: string, endIso: string, now: Date): EventPhase {
  const start = Date.parse(startIso);
  const end = Date.parse(endIso);
  const t = now.getTime();
  const toMinutes = (ms: number) => Math.ceil(ms / 60_000);
  if (t < start) return { phase: 'upcoming', progress: 0, minutes: toMinutes(start - t) };
  if (t >= end) return { phase: 'ended', progress: 1, minutes: 0 };
  return { phase: 'live', progress: (t - start) / (end - start), minutes: toMinutes(end - t) };
}
