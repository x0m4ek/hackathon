'use client';

import type { AttendanceStatus, UserEvent } from '@eventloop/shared';
import { CalendarX } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { EmptyCard } from '../agenda/now-next';
import { EventRow, timeStatus } from '../events/events-directory';

export function StatusPill({ status }: { status: AttendanceStatus }) {
  const t = useTranslations('account');
  return status === 'attended' ? (
    <span className="rounded-full bg-lime px-2.5 py-1 text-on-lime">✓ {t('pillAttended')}</span>
  ) : (
    <span className="rounded-full border-[1.5px] border-accent bg-accent-soft px-2.5 py-0.5 text-accent-ink">
      {t('pillGoing')}
    </span>
  );
}

/** A user's events as the wide /events rows, with their going / attended pill. */
export function UserEventList({ items, empty }: { items: UserEvent[]; empty: string }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);
  if (items.length === 0) return <EmptyCard icon={CalendarX}>{empty}</EmptyCard>;
  return (
    <ul className="space-y-5">
      {items.map(({ event, status }) => (
        <li key={event.id}>
          <EventRow
            event={event}
            status={timeStatus(event, now)}
            now={now}
            badge={status && <StatusPill status={status} />}
          />
        </li>
      ))}
    </ul>
  );
}
