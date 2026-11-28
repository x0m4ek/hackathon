'use client';

import {
  type CreateEventInput,
  type Event,
  EventSchema,
  EventStatsSchema,
  type Locale,
} from '@eventloop/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  CalendarDays,
  CalendarPlus,
  Clock,
  ExternalLink,
  MapPin,
  Radio,
  Search,
  Shapes,
  Trash2,
  Users,
} from 'lucide-react';
import { useLocale } from 'next-intl';
import { useState } from 'react';
import { z } from 'zod';
import { chipClass, controlClass } from '@/components/ui';
import { useLocalize } from '@/i18n/use-localize';
import { Link, useRouter } from '@/i18n/navigation';
import { formatTime } from '@/lib/format';
import { CATEGORY_ICON } from '@/lib/category-icon';
import { eventCover } from '@/lib/session-photo';
import { EventForm } from '../../event-form';
import { useCategories } from '../categories/use-categories';
import { EmptyState } from '../../ui/empty-state';
import { PageHeader } from '../../ui/page-header';
import { Button, ErrorNote } from '../../ui/primitives';
import { SidePanel } from '../../ui/side-panel';
import { Skeleton } from '../../ui/skeleton';
import { useConfirm } from '../../ui/confirm';
import { Badge, DataTable, IconButton, MediaCell, Stat, Thumb } from '../../ui/table';
import { useToast } from '../../ui/toast';
import { useAdminApi } from '../../use-admin-api';

export function EventsHome() {
  const adminApi = useAdminApi();
  const router = useRouter();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [creating, setCreating] = useState(false);
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [now] = useState(() => Date.now());
  const localize = useLocalize();
  const categories = useCategories();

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
  const confirm = useConfirm();
  const remove = useMutation({
    mutationFn: (event: Event) => adminApi(`/admin/events/${event.id}`, { method: 'DELETE' }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin'] });
      toast.success('Event deleted');
    },
    onError: (error) => toast.error(error),
  });
  async function askDelete(event: Event) {
    const ok = await confirm({
      title: `Delete ${localize(event.name)}?`,
      body: 'Removes the event with all rooms, sessions, speakers, announcements and saved schedules. This cannot be undone.',
      confirmLabel: 'Delete event',
      tone: 'danger',
      typeToConfirm: event.slug,
    });
    if (ok) remove.mutate(event);
  }
  const byId = new Map(categories.data?.map((c) => [c.id, c]));
  const used = categories.data?.filter((c) => events.data?.some((e) => e.categoryId === c.id));
  const q = query.trim().toLowerCase();
  const shown = events.data
    ?.filter((e) => !categoryId || e.categoryId === categoryId)
    .filter(
      (e) =>
        !q ||
        [...Object.values(e.name), e.slug, e.venueName, e.venueAddress]
          .join(' ')
          .toLowerCase()
          .includes(q),
    )
    .sort((a, b) => Date.parse(b.startsAt) - Date.parse(a.startsAt));

  return (
    <>
      <PageHeader
        title="Events"
        description="Everything you run with LinkUp. Open an event to manage its program, live changes and venue map."
        actions={
          <>
            <Button variant="primary" onClick={() => setCreating(true)}>
              <CalendarPlus className="size-4" aria-hidden /> New event
            </Button>
          </>
        }
      />
      <ErrorNote error={events.error} />

      {events.isPending ? (
        <Skeleton className="h-72 rounded-md" />
      ) : events.data?.length === 0 ? (
        <EmptyState
          icon={CalendarPlus}
          title="No events yet"
          body="Create an event from scratch, or import a whole program from a JSON file."
          action={
            <Button variant="primary" onClick={() => setCreating(true)}>
              Create your first event
            </Button>
          }
        />
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <label className="relative min-w-60 flex-1 sm:max-w-sm">
              <span className="sr-only">Search events</span>
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-3"
                aria-hidden
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search name, slug or venue"
                className={`h-11 pl-10 ${controlClass}`}
              />
            </label>
            {!!used?.length && (
              <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by category">
                <button
                  type="button"
                  className={chipClass(!categoryId)}
                  aria-pressed={!categoryId}
                  onClick={() => setCategoryId(null)}
                >
                  All
                </button>
                {used.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className={chipClass(c.id === categoryId)}
                    aria-pressed={c.id === categoryId}
                    onClick={() => setCategoryId(c.id)}
                  >
                    {localize(c.name)}
                  </button>
                ))}
              </div>
            )}
          </div>

          {shown?.length === 0 ? (
            <EmptyState
              icon={Search}
              title="No events match"
              body="Try another word, or clear the category filter."
            />
          ) : (
            <DataTable
              label="Events"
              rows={shown ?? []}
              rowKey={(e) => e.id}
              onRowClick={(e) => router.push(`/admin/e/${e.id}`)}
              footer={`${shown?.length ?? 0} of ${events.data?.length ?? 0} events`}
              columns={[
                {
                  key: 'event',
                  header: 'Event',
                  icon: CalendarDays,
                  className: 'max-w-80',
                  cell: (e) => (
                    <MediaCell
                      media={<Thumb src={eventCover(e)} />}
                      title={
                        <Link href={`/admin/e/${e.id}`} className="hover:underline">
                          {localize(e.name)}
                        </Link>
                      }
                      subtitle={<span className="font-mono">/e/{e.slug}</span>}
                    />
                  ),
                },
                {
                  key: 'category',
                  header: 'Category',
                  icon: Shapes,
                  cell: (e) => {
                    const c = e.categoryId ? byId.get(e.categoryId) : undefined;
                    if (!c) return <span className="text-ink-3">—</span>;
                    const Icon = CATEGORY_ICON[c.icon];
                    return (
                      <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-ink-2">
                        <Icon className="size-4 text-accent-ink" aria-hidden /> {localize(c.name)}
                      </span>
                    );
                  },
                },
                {
                  key: 'when',
                  header: 'When',
                  icon: Clock,
                  className: 'whitespace-nowrap',
                  cell: (e) => <When event={e} />,
                },
                {
                  key: 'venue',
                  header: 'Venue',
                  icon: MapPin,
                  className: 'max-w-48',
                  cell: (e) => <p className="truncate text-ink-2">{e.venueName}</p>,
                },
                {
                  key: 'attendees',
                  header: 'Attendees',
                  align: 'right',
                  cell: (e) => <Attendees eventId={e.id} />,
                },
                {
                  key: 'status',
                  header: 'Status',
                  icon: Activity,
                  cell: (e) => (
                    <span className="flex gap-1.5">
                      {now < Date.parse(e.startsAt) ? (
                        <Badge>Upcoming</Badge>
                      ) : now < Date.parse(e.endsAt) ? (
                        <Badge tone="accent" icon={Radio}>
                          Live
                        </Badge>
                      ) : (
                        <Badge tone="muted">Ended</Badge>
                      )}
                      {!e.published && <Badge tone="ink">Draft</Badge>}
                    </span>
                  ),
                },
              ]}
              actions={(e) => (
                <span className="flex items-center gap-1">
                  <a
                    href={`/e/${e.slug}`}
                    target="_blank"
                    rel="noreferrer"
                    title="Attendee view"
                    aria-label={`Open ${localize(e.name)} attendee view`}
                    className="grid size-9 place-items-center rounded-full text-ink-3 transition-colors hover:bg-surface-2 hover:text-ink"
                  >
                    <ExternalLink className="size-4" aria-hidden />
                  </a>
                  <IconButton
                    label={`Delete ${localize(e.name)}`}
                    tone="danger"
                    onClick={() => void askDelete(e)}
                  >
                    <Trash2 className="size-4" aria-hidden />
                  </IconButton>
                </span>
              )}
            />
          )}
        </>
      )}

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

function Attendees({ eventId }: { eventId: string }) {
  const adminApi = useAdminApi();
  const stats = useQuery({
    queryKey: ['admin', 'stats', eventId],
    queryFn: () => adminApi(`/admin/events/${eventId}/stats`, { schema: EventStatsSchema }),
  });
  return <Stat icon={Users}>{stats.data?.attendees ?? '—'}</Stat>;
}

function When({ event }: { event: Event }) {
  const locale = useLocale() as Locale;
  const tz = event.timezone;
  const short = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', timeZone: tz });
  const start = short.format(Date.parse(event.startsAt));
  const end = short.format(Date.parse(event.endsAt));
  const year = new Intl.DateTimeFormat(locale, { year: 'numeric', timeZone: tz }).format(
    Date.parse(event.endsAt),
  );
  return (
    <>
      <p className="font-semibold text-ink">
        {start}
        {start !== end && ` – ${end}`} {year}
      </p>
      <p className="text-xs text-ink-3 tabular-nums">
        {formatTime(event.startsAt, tz, locale)} – {formatTime(event.endsAt, tz, locale)}
      </p>
    </>
  );
}
