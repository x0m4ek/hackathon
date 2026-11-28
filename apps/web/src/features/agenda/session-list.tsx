'use client';

import { type Locale, type Session } from '@eventloop/shared';
import { useLocale } from 'next-intl';
import { formatTime } from '@/lib/format';
import { useEvent } from '../event/event-context';
import { useSchedule } from '../schedule/use-schedule';
import { SessionCard } from './session-card';

/** Sessions grouped by start time — parallel sessions share one time label. */
export function SessionList({
  sessions,
  dimUpcoming = false,
}: {
  sessions: Session[];
  dimUpcoming?: boolean;
}) {
  const locale = useLocale() as Locale;
  const { slug, timeZone } = useEvent();
  const schedule = useSchedule(slug);

  const groups = new Map<string, Session[]>();
  for (const session of sessions)
    groups.set(session.startsAt, [...(groups.get(session.startsAt) ?? []), session]);

  return (
    <div className="space-y-6">
      {[...groups].map(([startsAt, group]) => (
        <section key={startsAt} aria-label={formatTime(startsAt, timeZone, locale)}>
          <h3 className="mb-2 text-xs font-light tracking-wide text-ink-3">
            {formatTime(startsAt, timeZone, locale)}
          </h3>
          <div className="space-y-3">
            {group.map((session) => (
              <SessionCard
                key={session.id}
                session={session}
                starred={schedule.sessionIds.has(session.id)}
                onToggleStar={() => schedule.toggle(session.id)}
                dimUpcoming={dimUpcoming}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
