'use client';

import { type CreateEventInput, type Event, EventSchema } from '@eventloop/shared';
import { useQuery } from '@tanstack/react-query';
import { ExternalLink } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { useLocalize } from '@/i18n/use-localize';
import { Link } from '@/i18n/navigation';
import { useLiveEvent } from '../event/use-live-event';
import { usePublicEvent } from '../event/use-public-event';
import { AnnouncementsTab } from './announcements-tab';
import { ClockTab } from './clock-tab';
import { EventForm } from './event-form';
import { RoomsTab } from './rooms-tab';
import { SessionsTab } from './sessions-tab';
import { ShareCard } from './share-card';
import { SpeakersTab } from './speakers-tab';
import { Card, ErrorNote } from './ui';
import { useAdminApi } from './use-admin-api';
import { useEventMutation } from './use-event-mutation';

const TABS = [
  { id: 'sessions', label: 'Sessions' },
  { id: 'announcements', label: 'Announcements' },
  { id: 'clock', label: 'Clock' },
  { id: 'rooms', label: 'Rooms' },
  { id: 'speakers', label: 'Speakers' },
  { id: 'details', label: 'Details' },
  { id: 'share', label: 'Share' },
] as const;
type TabId = (typeof TABS)[number]['id'];

export function EventEditor({ eventId }: { eventId: string }) {
  const adminApi = useAdminApi();
  const localize = useLocalize();
  const tabParam = useSearchParams().get('tab');
  const tab: TabId = TABS.some((t) => t.id === tabParam) ? (tabParam as TabId) : 'sessions';

  const adminEvent = useQuery({
    queryKey: ['admin', 'event', eventId],
    queryFn: () => adminApi(`/admin/events/${eventId}`, { schema: EventSchema }),
  });
  const slug = adminEvent.data?.slug ?? '';
  const publicEvent = usePublicEvent(slug, { enabled: Boolean(slug) });
  useLiveEvent(slug, publicEvent.data?.event.id);

  if (adminEvent.error) return <ErrorNote error={adminEvent.error} />;
  if (!publicEvent.data) return <p className="text-sm text-ink-2">Loading…</p>;
  const data = publicEvent.data;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link href="/admin" className="text-sm text-ink-3 hover:text-ink">
            ← All events
          </Link>
          <h1 className="mt-1 text-2xl font-medium tracking-[-0.02em]">
            {localize(data.event.name)}
          </h1>
        </div>
        <Link
          href={`/e/${data.event.slug}`}
          target="_blank"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-2 hover:text-ink"
        >
          Attendee view <ExternalLink className="size-4" aria-hidden />
        </Link>
      </div>

      <nav
        className="-mx-1 flex gap-1 overflow-x-auto border-b border-line"
        aria-label="Event sections"
      >
        {TABS.map((t) => (
          <Link
            key={t.id}
            href={`/admin/events/${eventId}?tab=${t.id}`}
            aria-current={tab === t.id ? 'page' : undefined}
            className={`shrink-0 border-b-2 px-3 py-2 text-sm font-medium transition-colors ${
              tab === t.id
                ? 'border-ink text-ink'
                : 'border-transparent text-ink-3 hover:text-ink-2'
            }`}
          >
            {t.label}
          </Link>
        ))}
      </nav>

      {tab === 'sessions' && <SessionsTab data={data} />}
      {tab === 'announcements' && <AnnouncementsTab data={data} />}
      {tab === 'clock' && <ClockTab data={data} />}
      {tab === 'rooms' && <RoomsTab data={data} />}
      {tab === 'speakers' && <SpeakersTab data={data} />}
      {tab === 'details' && adminEvent.data && <DetailsTab event={adminEvent.data} />}
      {tab === 'share' && <ShareCard slug={data.event.slug} />}
    </div>
  );
}

function DetailsTab({ event }: { event: Event }) {
  const adminApi = useAdminApi();
  const update = useEventMutation(event.slug, (input: CreateEventInput) =>
    adminApi(`/admin/events/${event.id}`, { method: 'PATCH', body: input }),
  );
  return (
    <Card title="Event details">
      <EventForm
        event={event}
        submitLabel="Save changes"
        pending={update.isPending}
        error={update.error}
        onSubmit={(input) => update.mutate(input)}
      />
      {update.isSuccess && <p className="mt-3 text-sm text-ok">Saved.</p>}
    </Card>
  );
}
