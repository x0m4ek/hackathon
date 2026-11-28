import type { Session } from '@eventloop/shared';

export type SessionState = 'live' | 'upcoming' | 'past' | 'cancelled';

export function sessionState(session: Session, now: Date): SessionState {
  if (session.status === 'cancelled') return 'cancelled';
  const t = now.getTime();
  if (t >= Date.parse(session.endsAt)) return 'past';
  if (t >= Date.parse(session.startsAt)) return 'live';
  return 'upcoming';
}
