'use client';

import {
  type CreateEventInput,
  type Event,
  EventSchema,
  EventStatsSchema,
  type Locale,
} from '@eventloop/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowUpRight, CalendarPlus, MapPin, Users } from 'lucide-react';
import { useLocale } from 'next-intl';
import { useState } from 'react';
import { z } from 'zod';
import { useLocalize } from '@/i18n/use-localize';
import { Link, useRouter } from '@/i18n/navigation';
import { formatDay } from '@/lib/format';
import { EventForm } from '../../event-form';
import { ImportPanel } from '../../import-panel';
import { EmptyState } from '../../ui/empty-state';
import { PageHeader } from '../../ui/page-header';
import { Button, Card, ErrorNote } from '../../ui/primitives';
import { SidePanel } from '../../ui/side-panel';
import { Skeleton } from '../../ui/skeleton';
import { useToast } from '../../ui/toast';
import { useAdminApi } from '../../use-admin-api';

export function EventsHome() {
  const adminApi = useAdminApi();
  const router = useRouter();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [creating, setCreating] = useState(false);

  const events = useQuery({
    queryKey: ['admin', 'events'],
    queryFn: () => adminApi('/admin/events', { schema: z.array(EventSchema) }),
  });
  const create = useMutation({
    mutationFn: (input: CreateEventInput) =>
      adminApi<Event>('/admin/events', { method: 'POST', body: input, schema: EventSchema }),
    onSuccess: (event) => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'events'] });
      toast.success('Event created');
      router.push(`/admin/e/${event.id}`);
    },
  });

  return (
    <>
      <PageHeader
        title="Events"
        description="Everything you run with LinkUp. Open an event to manage its program, live changes and venue map."
        actions={
          <Button variant="primary" onClick={() => setCreating(true)}>
            <CalendarPlus className="size-4" aria-hidden /> New event
          </Button>
        }
      />
      <ErrorNote error={events.error} />

      {events.isPending ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="h-44 rounded-md" />
          ))}
        </div>
      ) : events.data?.length === 0 ? (
        <EmptyState
          icon={CalendarPlus}
          title="No events yet"
          body="Create an event from scratch, or import a whole program from a JSON file below."
          action={
            <Button variant="primary" onClick={() => setCreating(true)}>
              Create your first event
            </Button>
          }
        />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {events.data?.map((event) => (
            <li key={event.id}>
              <EventCard event={event} />
            </li>
          ))}
        </ul>
      )}

      <div className="mt-10">
        <Card title="Import an event">
          <p className="mb-4 text-sm text-ink-2">
            One JSON file describes the whole event: rooms, speakers and sessions. Re-importing
            updates it and keeps attendees&apos; saved sessions.
          </p>
          <ImportPanel
            onImported={(r) => {
              toast.success(
                `Imported: ${r.created} created, ${r.updated} updated, ${r.deleted} removed`,
              );
              router.push(`/admin/e/${r.eventId}`);
            }}
          />
        </Card>
      </div>

      <SidePanel
        open={creating}
        onClose={() => setCreating(false)}
        title="New event"
        description="You can add rooms, speakers and sessions next."
      >
        <EventForm
          submitLabel="Create event"
          pending={create.isPending}
          error={create.error}
          onSubmit={(input) => create.mutate(input)}
        />
      </SidePanel>
    </>
  );
}

function EventCard({ event }: { event: Event }) {
  const adminApi = useAdminApi();
  const localize = useLocalize();
  const locale = useLocale() as Locale;
  const stats = useQuery({
    queryKey: ['admin', 'stats', event.id],
    queryFn: () => adminApi(`/admin/events/${event.id}/stats`, { schema: EventStatsSchema }),
  });
  const sameDay =
    formatDay(event.startsAt, event.timezone, locale) ===
    formatDay(event.endsAt, event.timezone, locale);

  return (
    <Link
      href={`/admin/e/${event.id}`}
      className="group flex h-full flex-col rounded-md border-[1.5px] border-line bg-card p-6 transition-[box-shadow,transform] duration-200 ease-smooth hover:-translate-y-0.5 hover:shadow-lg hover:shadow-shadow"
    >
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-lg leading-snug font-medium tracking-[-0.015em] [overflow-wrap:anywhere]">
          {localize(event.name)}
        </h2>
        <ArrowUpRight
          className="size-5 shrink-0 text-ink-3 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          aria-hidden
        />
      </div>
      <p className="mt-1 text-sm text-ink-2 first-letter:uppercase">
        {formatDay(event.startsAt, event.timezone, locale)}
        {!sameDay && ` – ${formatDay(event.endsAt, event.timezone, locale)}`}
      </p>
      <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 pt-6 text-xs text-ink-3">
        <span className="inline-flex items-center gap-1.5">
          <MapPin className="size-3.5" aria-hidden /> {event.venueName}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Users className="size-3.5" aria-hidden />{' '}
          {stats.data ? `${stats.data.attendees} attendees` : '—'}
        </span>
        <span className="font-mono">/e/{event.slug}</span>
      </div>
    </Link>
  );
}
