import type { Event } from './schemas/event.js';
import type { Session } from './schemas/session.js';

/** Event time: real time, or the admin-set simulated time that keeps ticking from when it was set. */
export function effectiveNow(
  event: Pick<Event, 'simulatedNow' | 'simulatedSetAt'>,
  realNow: Date,
): Date {
  if (!event.simulatedNow || !event.simulatedSetAt) return realNow;
  const elapsed = realNow.getTime() - Date.parse(event.simulatedSetAt);
  return new Date(Date.parse(event.simulatedNow) + elapsed);
}

export interface NowNext {
  now: Session[];
  next: Session[];
}

/** Running sessions and every (parallel) session sharing the earliest upcoming start. Cancelled ones are ignored. */
export function nowNext(sessions: Session[], now: Date): NowNext {
  const t = now.getTime();
  const active = sessions
    .filter((s) => s.status !== 'cancelled')
    .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));

  const running = active.filter((s) => Date.parse(s.startsAt) <= t && t < Date.parse(s.endsAt));
  const upcoming = active.filter((s) => Date.parse(s.startsAt) > t);
  const nextStart = upcoming[0]?.startsAt;
  return {
    now: running,
    next: nextStart ? upcoming.filter((s) => s.startsAt === nextStart) : [],
  };
}
