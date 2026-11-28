'use client';

import { buttonClass } from '@/components/ui';
import {
  type Event,
  EventSchema,
  type Locale,
  type PublicEvent,
  effectiveNow,
} from '@eventloop/shared';
import { useQuery } from '@tanstack/react-query';
import { ExternalLink } from 'lucide-react';
import { useLocale } from 'next-intl';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { Link } from '@/i18n/navigation';
import { formatTime } from '@/lib/format';
import { useLiveEvent } from '../../event/use-live-event';
import { usePublicEvent } from '../../event/use-public-event';
import { ErrorNote } from '../ui/primitives';
import { PageSkeleton } from '../ui/skeleton';
import { useAdminApi } from '../use-admin-api';
import { AdminContent } from './admin-shell';
import { EventSwitcher } from './event-switcher';
import { Topbar } from './topbar';

interface AdminEventValue {
  event: Event;
  data: PublicEvent;
  /** Event time, honouring the demo clock; ticks every 15 s. */
  now: Date;
  connected: boolean;
}

const AdminEventContext = createContext<AdminEventValue | null>(null);

export function AdminEventProvider({
  eventId,
  children,
}: {
  eventId: string;
  children: ReactNode;
}) {
  const adminApi = useAdminApi();
  const locale = useLocale() as Locale;
  const adminEvent = useQuery({
    queryKey: ['admin', 'event', eventId],
    queryFn: () => adminApi(`/admin/events/${eventId}`, { schema: EventSchema }),
  });
  const slug = adminEvent.data?.slug ?? '';
  const publicEvent = usePublicEvent(slug, { enabled: Boolean(slug) });
  const { connected } = useLiveEvent(slug, publicEvent.data?.event.id);
  const [realNow, setRealNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setRealNow(new Date()), 15_000);
    return () => clearInterval(id);
  }, []);

  const data = publicEvent.data;
  const event = data?.event ?? adminEvent.data;
  const now = event ? effectiveNow(event, realNow) : realNow;

  return (
    <>
      <Topbar
        actions={
          data && (
            <Link
              href={`/e/${data.event.slug}`}
              target="_blank"
              aria-label="Attendee view"
              className={`${buttonClass('secondary', 'sm')} max-sm:w-9 max-sm:px-0`}
            >
              <span className="max-sm:hidden">Attendee view</span>
              <ExternalLink className="size-3.5" aria-hidden />
            </Link>
          )
        }
      >
        {event && <EventSwitcher current={event} />}
        {event && (
          <span
            className="hidden items-center gap-2 text-sm text-ink-3 sm:inline-flex"
            title={event.simulatedNow ? 'Simulated event time' : 'Event time'}
          >
            <span
              className={`size-2 rounded-full ${connected ? 'bg-ok' : 'bg-ink-3'}`}
              aria-hidden
            />
            <span className="tabular-nums">
              {formatTime(now.toISOString(), event.timezone, locale)}
            </span>
            {event.simulatedNow && (
              <span className="rounded-full bg-warn-soft px-2 py-0.5 font-mono text-[11px] font-bold uppercase text-warn">
                demo clock
              </span>
            )}
          </span>
        )}
      </Topbar>
      <AdminContent>
        {adminEvent.error ? (
          <ErrorNote error={adminEvent.error} />
        ) : !data || !adminEvent.data ? (
          <PageSkeleton />
        ) : (
          <AdminEventContext.Provider value={{ event: data.event, data, now, connected }}>
            {children}
          </AdminEventContext.Provider>
        )}
      </AdminContent>
    </>
  );
}

export function useAdminEvent(): AdminEventValue {
  const value = useContext(AdminEventContext);
  if (!value) throw new Error('useAdminEvent must be used inside <AdminEventProvider>');
  return value;
}
