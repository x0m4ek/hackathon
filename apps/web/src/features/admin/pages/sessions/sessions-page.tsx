'use client';

import { buttonClass, segmentClass, segmentTrackClass } from '@/components/ui';
import { Link } from '@/i18n/navigation';
import type { CreateSessionInput, Locale, Session } from '@eventloop/shared';
import {
  Activity,
  Ban,
  Clock,
  DoorOpen,
  Mic,
  Radio,
  Users,
  CalendarDays,
  LayoutGrid,
  List,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import { useLocale } from 'next-intl';
import { useMemo, useState } from 'react';
import { useLocalize } from '@/i18n/use-localize';
import { formatDay, formatRange } from '@/lib/format';
import { useAdminEvent } from '../../shell/admin-event-context';
import { useConfirm } from '../../ui/confirm';
import { EmptyState } from '../../ui/empty-state';
import { PageHeader } from '../../ui/page-header';
import { Button, TextInput } from '../../ui/primitives';
import { Select } from '../../ui/select';
import { SidePanel } from '../../ui/side-panel';
import { Avatar, Badge, DataTable, IconButton, MediaCell, Stat, Thumb } from '../../ui/table';
import { sessionCover } from '@/lib/session-photo';
import { useAdminApi } from '../../use-admin-api';
import { useEventAction } from '../../use-event-action';
import { useEventStats } from '../../use-event-stats';
import { matchesSearch } from '@/lib/session-search';
import { SessionForm } from './session-form';
import { SessionsGrid } from './sessions-grid';

type StatusFilter = 'all' | 'scheduled' | 'cancelled';

export function SessionsPage() {
  const { event, data, now: clock } = useAdminEvent();
  const now = clock.getTime();
  const adminApi = useAdminApi();
  const confirm = useConfirm();
  const localize = useLocalize();
  const locale = useLocale() as Locale;
  const stats = useEventStats(event.id);
  const [query, setQuery] = useState('');
  const [roomId, setRoomId] = useState('');
  const [status, setStatus] = useState<StatusFilter>('all');
  const [editing, setEditing] = useState<Session | 'new' | null>(null);
  const [view, setView] = useState<'table' | 'grid'>('table');

  const rooms = useMemo(() => new Map(data.rooms.map((r) => [r.id, r])), [data.rooms]);
  const speakers = useMemo(() => new Map(data.speakers.map((s) => [s.id, s])), [data.speakers]);
  const stars = useMemo(
    () => new Map(stats.data?.stars.map((s) => [s.sessionId, s.count])),
    [stats.data],
  );
  const base = `/admin/events/${event.id}/sessions`;

  const visible = data.sessions.filter(
    (s) =>
      matchesSearch(s, rooms, speakers, query) &&
      (!roomId || s.roomId === roomId) &&
      (status === 'all' || s.status === status),
  );

  const save = useEventAction(
    event.slug,
    ({ id, input }: { id?: string; input: CreateSessionInput }) =>
      adminApi(id ? `${base}/${id}` : base, { method: id ? 'PATCH' : 'POST', body: input }),
    ({ id }) => (id ? 'Session updated — attendees see it now' : 'Session added'),
  );
  const toggle = useEventAction(
    event.slug,
    (s: Session) =>
      adminApi(`${base}/${s.id}/${s.status === 'cancelled' ? 'restore' : 'cancel'}`, {
        method: 'POST',
      }),
    (s) => (s.status === 'cancelled' ? 'Session restored' : 'Session cancelled'),
  );
  const remove = useEventAction(
    event.slug,
    (s: Session) => adminApi(`${base}/${s.id}`, { method: 'DELETE' }),
    'Session deleted',
  );

  // Sessions live in rooms, so an event without rooms starts there.
  const addRoom = (
    <Link href={`/admin/e/${event.id}/rooms`} className={buttonClass('primary')}>
      <DoorOpen className="size-4" aria-hidden /> Add a room first
    </Link>
  );

  return (
    <>
      <PageHeader
        title="Sessions"
        description="Everything on the program. Edits reach attendees' phones the moment you save."
        actions={
          data.rooms.length ? (
            <Button variant="primary" onClick={() => setEditing('new')}>
              <Plus className="size-4" aria-hidden /> New session
            </Button>
          ) : (
            addRoom
          )
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <label className="relative min-w-[14rem] flex-1">
          <span className="sr-only">Search sessions</span>
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-3"
            aria-hidden
          />
          <TextInput
            className="pl-9"
            placeholder="Search title, room or speaker"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <Select
          aria-label="Room"
          className="sm:min-w-44"
          value={roomId}
          onChange={setRoomId}
          options={[
            { value: '', label: 'All rooms' },
            ...data.rooms.map((r) => ({ value: r.id, label: localize(r.name) })),
          ]}
        />
        <Select<StatusFilter>
          aria-label="Status"
          className="sm:min-w-36"
          value={status}
          onChange={setStatus}
          options={[
            { value: 'all', label: 'Any status' },
            { value: 'scheduled', label: 'Scheduled' },
            { value: 'cancelled', label: 'Cancelled' },
          ]}
        />
        <div className={segmentTrackClass} role="group" aria-label="View">
          {(
            [
              ['table', List, 'Table'],
              ['grid', LayoutGrid, 'Rooms × time'],
            ] as const
          ).map(([id, Icon, label]) => (
            <button
              key={id}
              type="button"
              aria-pressed={view === id}
              onClick={() => setView(id)}
              className={segmentClass(view === id)}
            >
              <Icon className="size-4" aria-hidden /> {label}
            </button>
          ))}
        </div>
      </div>

      {data.sessions.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="No sessions yet"
          body={
            data.rooms.length
              ? 'Add the first session to build the program.'
              : 'Add a room first, then put sessions in it.'
          }
          action={
            data.rooms.length ? (
              <Button variant="primary" onClick={() => setEditing('new')}>
                Add a session
              </Button>
            ) : (
              addRoom
            )
          }
        />
      ) : visible.length === 0 ? (
        <EmptyState
          icon={Search}
          title="Nothing matches"
          body="Try another word, or clear the filters."
          action={
            <Button
              onClick={() => {
                setQuery('');
                setRoomId('');
                setStatus('all');
              }}
            >
              Clear filters
            </Button>
          }
        />
      ) : view === 'grid' ? (
        <SessionsGrid data={{ ...data, sessions: visible }} onEdit={(s) => setEditing(s)} />
      ) : (
        <DataTable
          label="Sessions"
          rows={visible}
          rowKey={(s) => s.id}
          onRowClick={(s) => setEditing(s)}
          rowMuted={(s) => s.status === 'cancelled'}
          footer={`${visible.length} of ${data.sessions.length} sessions`}
          columns={[
            {
              key: 'session',
              header: 'Session',
              icon: Mic,
              className: 'max-w-72',
              cell: (s) => (
                <MediaCell
                  media={<Thumb src={sessionCover(s, rooms.get(s.roomId), 'sm')} />}
                  title={localize(s.title)}
                  strike={s.status === 'cancelled'}
                  subtitle={
                    <span className="flex items-center gap-1.5">
                      <span className="capitalize">{s.kind}</span>
                      {s.track && <span>· {s.track}</span>}
                    </span>
                  }
                />
              ),
            },
            {
              key: 'when',
              header: 'When',
              icon: Clock,
              className: 'whitespace-nowrap',
              cell: (s) => (
                <>
                  <p className="font-semibold text-ink tabular-nums">
                    {formatRange(s.startsAt, s.endsAt, event.timezone, locale)}
                  </p>
                  <p className="text-xs text-ink-3 first-letter:uppercase">
                    {formatDay(s.startsAt, event.timezone, locale)}
                  </p>
                </>
              ),
            },
            {
              key: 'room',
              header: 'Room',
              icon: DoorOpen,
              cell: (s) => {
                const room = rooms.get(s.roomId);
                return room ? (
                  <span className="inline-flex items-center gap-2 text-ink-2">
                    <span
                      aria-hidden
                      className="size-2.5 rounded-full"
                      style={{ background: `var(--color-zone-${room.zone})` }}
                    />
                    {localize(room.name)}
                  </span>
                ) : (
                  '—'
                );
              },
            },
            {
              key: 'speakers',
              header: 'Speakers',
              icon: Users,
              cell: (s) => {
                const list = s.speakerIds.flatMap((id) => speakers.get(id) ?? []);
                if (!list.length) return <span className="text-ink-3">—</span>;
                return (
                  <span className="flex items-center" title={list.map((p) => p.name).join(', ')}>
                    {list.slice(0, 3).map((p) => (
                      <span key={p.id} className="-ml-2 first:ml-0">
                        <Avatar name={p.name} photoUrl={p.photoUrl} />
                      </span>
                    ))}
                    {list.length > 3 && (
                      <span className="ml-1.5 text-xs font-bold text-ink-3">
                        +{list.length - 3}
                      </span>
                    )}
                  </span>
                );
              },
            },
            {
              key: 'status',
              header: 'Status',
              icon: Activity,
              cell: (s) =>
                s.status === 'cancelled' ? (
                  <Badge tone="danger" icon={Ban}>
                    Cancelled
                  </Badge>
                ) : now >= Date.parse(s.endsAt) ? (
                  <Badge tone="muted">Ended</Badge>
                ) : now >= Date.parse(s.startsAt) ? (
                  <Badge tone="accent" icon={Radio}>
                    Live
                  </Badge>
                ) : (
                  <Badge>Scheduled</Badge>
                ),
            },
            {
              key: 'stars',
              header: 'Stars',
              align: 'right',
              cell: (s) => <Stat icon={Star}>{stars.get(s.id) ?? 0}</Stat>,
            },
          ]}
          actions={(s) => {
            const cancelled = s.status === 'cancelled';
            return (
              <>
                <IconButton label="Edit" onClick={() => setEditing(s)}>
                  <Pencil className="size-4" aria-hidden />
                </IconButton>
                <IconButton
                  label={cancelled ? 'Restore' : 'Cancel session'}
                  onClick={() => toggle.mutate(s)}
                >
                  {cancelled ? (
                    <RotateCcw className="size-4" aria-hidden />
                  ) : (
                    <Ban className="size-4" aria-hidden />
                  )}
                </IconButton>
                <IconButton
                  label="Delete"
                  tone="danger"
                  onClick={async () => {
                    const ok = await confirm({
                      title: 'Delete this session?',
                      body: `"${localize(s.title)}" disappears from every attendee's agenda and saved schedule. To keep it visible as cancelled, use Cancel instead.`,
                      confirmLabel: 'Delete session',
                      tone: 'danger',
                    });
                    if (ok) remove.mutate(s);
                  }}
                >
                  <Trash2 className="size-4" aria-hidden />
                </IconButton>
              </>
            );
          }}
        />
      )}

      <SidePanel
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing === 'new' ? 'New session' : 'Edit session'}
        description={`Times are in ${event.timezone}.`}
      >
        <SessionForm
          data={data}
          session={editing === 'new' ? undefined : (editing ?? undefined)}
          pending={save.isPending}
          error={save.error}
          onSubmit={(input) =>
            save.mutate(
              { id: editing === 'new' ? undefined : editing?.id, input },
              { onSuccess: () => setEditing(null) },
            )
          }
        />
      </SidePanel>
    </>
  );
}
