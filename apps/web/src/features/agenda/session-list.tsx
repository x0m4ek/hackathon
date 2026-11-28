'use client';

import { type Locale, type Session } from '@eventloop/shared';
import { useLocale } from 'next-intl';
import { dayKey, formatDay, formatTime } from '@/lib/format';
import { useEvent } from '../event/event-context';
import { useSchedule } from '../schedule/use-schedule';
import { SessionCard } from './session-card';
import { sessionState } from './session-state';

/** Sessions grouped by start time — parallel sessions share one time label; multi-day lists get day headers. */
export function SessionList({
  sessions,
  dimUpcoming = false,
  highlightStarred = false,
}: {
  sessions: Session[];
  dimUpcoming?: boolean;
  highlightStarred?: boolean;
}) {
  const locale = useLocale() as Locale;
  const { slug, timeZone, now } = useEvent();
  const schedule = useSchedule(slug);

  const groups = new Map<string, Session[]>();
  for (const session of sessions)
    groups.set(session.startsAt, [...(groups.get(session.startsAt) ?? []), session]);

  const multiDay = new Set([...groups.keys()].map((iso) => dayKey(iso, timeZone))).size > 1;
  let lastDay = '';

  return (
    // Timeline: a dashed rail on the left with a dot per time slot (lime while something in it runs).
    <div className="space-y-6 border-l-[1.5px] border-dashed border-line pl-5 sm:pl-6">
      {[...groups].map(([startsAt, group]) => {
        const states = group.map((s) => sessionState(s, now));
        const live = states.includes('live');
        // Same fade as the cards (session-card: opacity-60) once nothing in the slot is still to come.
        const done = states.every((st) => st === 'past' || st === 'cancelled');
        const day = dayKey(startsAt, timeZone);
        const newDay = multiDay && day !== lastDay;
        lastDay = day;
        return (
          <section
            key={startsAt}
            aria-label={formatTime(startsAt, timeZone, locale)}
            className="relative"
          >
            {newDay && (
              <h2 className="relative mb-4 pt-2 text-base font-bold tracking-[-0.01em] first-letter:uppercase">
                <span
                  aria-hidden
                  className="absolute top-[13px] -left-[27px] size-3 rounded-full bg-ink sm:-left-[31px]"
                />
                {formatDay(startsAt, timeZone, locale)}
              </h2>
            )}
            <div className="lg:grid lg:grid-cols-[64px_minmax(0,1fr)] lg:gap-4">
              <h3
                className={`relative mb-2 font-mono text-xs font-bold tracking-[0.06em] uppercase lg:mb-0 lg:pt-6 lg:text-sm ${done ? 'text-ink-3 opacity-60' : 'text-ink'}`}
              >
                <span
                  aria-hidden
                  className={`absolute top-[3px] -left-[26px] size-2.5 rounded-full border-2 sm:-left-[30px] lg:top-[27px] ${
                    live ? 'border-accent-ink bg-lime' : 'border-field bg-card'
                  }`}
                />
                {formatTime(startsAt, timeZone, locale)}
              </h3>
              {/* auto-fit: one session fills the row, parallel sessions split it */}
              <div className="grid gap-3 lg:grid-cols-[repeat(auto-fit,minmax(300px,1fr))]">
                {group.map((session) => (
                  <SessionCard
                    key={session.id}
                    session={session}
                    starred={schedule.sessionIds.has(session.id)}
                    onToggleStar={() => schedule.toggle(session.id)}
                    dimUpcoming={dimUpcoming}
                    highlight={highlightStarred && schedule.sessionIds.has(session.id)}
                  />
                ))}
              </div>
            </div>
          </section>
        );
      })}
    </div>
  );
}
