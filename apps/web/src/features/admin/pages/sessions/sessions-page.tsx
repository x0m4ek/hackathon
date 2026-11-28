'use client';

import type { CreateSessionInput, Locale, Session } from '@eventloop/shared';
import {
  Ban,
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
import { Button, SelectInput, TextInput } from '../../ui/primitives';
import { SidePanel } from '../../ui/side-panel';
import { IconButton, Table, Td, Th, Tr } from '../../ui/table';
import { useAdminApi } from '../../use-admin-api';
import { useEventAction } from '../../use-event-action';
import { useEventStats } from '../../use-event-stats';
import { matchesSearch } from './search';
import { SessionForm } from './session-form';
import { SessionsGrid } from './sessions-grid';

type StatusFilter = 'all' | 'scheduled' | 'cancelled';

export function SessionsPage() {
  const { event, data } = useAdminEvent();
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

  return (
    <>
      <PageHeader
        title="Sessions"
        description="Everything on the program. Edits reach attendees' phones the moment you save."
        actions={
          <Button
            variant="primary"
            onClick={() => setEditing('new')}
            disabled={data.rooms.length === 0}
            title={data.rooms.length ? undefined : 'Add a room first'}
          >
            <Plus className="size-4" aria-hidden /> New session
          </Button>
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
        <SelectInput
          aria-label="Room"
          className="w-auto! sm:min-w-44"
          value={roomId}
          onChange={(e) => setRoomId(e.target.value)}
        >
          <option value="">All rooms</option>
          {data.rooms.map((r) => (
            <option key={r.id} value={r.id}>
              {localize(r.name)}
            </option>
          ))}
        </SelectInput>
        <SelectInput
          aria-label="Status"
          className="w-auto! sm:min-w-36"
          value={status}
          onChange={(e) => setStatus(e.target.value as StatusFilter)}
        >
          <option value="all">Any status</option>
          <option value="scheduled">Scheduled</option>
          <option value="cancelled">Cancelled</option>
        </SelectInput>
        <div
          className="flex rounded-full border border-line bg-bg p-0.5"
          role="group"
          aria-label="View"
        >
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
              className={`inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm transition-colors ${view === id ? 'bg-surface-2 text-ink' : 'text-ink-3 hover:text-ink'}`}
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
            ) : undefined
          }
        />
      ) : view === 'grid' ? (
        <SessionsGrid data={data} onEdit={(s) => setEditing(s)} />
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
      ) : (
        <Table label="Sessions">
          <thead>
            <tr>
              <Th>When</Th>
              <Th>Session</Th>
              <Th>Room</Th>
              <Th className="text-right">Stars</Th>
              <Th>
                <span className="sr-only">Actions</span>
              </Th>
            </tr>
          </thead>
          <tbody>
            {visible.map((s) => {
              const cancelled = s.status === 'cancelled';
              const room = rooms.get(s.roomId);
              const names = s.speakerIds
                .map((id) => speakers.get(id)?.name)
                .filter(Boolean)
                .join(', ');
              return (
                <Tr key={s.id} muted={cancelled}>
                  <Td className="whitespace-nowrap tabular-nums">
                    <span className="block text-ink">
                      {formatRange(s.startsAt, s.endsAt, event.timezone, locale)}
                    </span>
                    <span className="block text-xs text-ink-3 first-letter:uppercase">
                      {formatDay(s.startsAt, event.timezone, locale)}
                    </span>
                  </Td>
                  <Td>
                    <span
                      className={`block font-medium ${cancelled ? 'line-through' : 'text-ink'}`}
                    >
                      {localize(s.title)}
                    </span>
                    <span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-ink-3">
                      <span className="capitalize">{s.kind}</span>
                      {s.track && <span>· {s.track}</span>}
                      {names && <span>· {names}</span>}
                      {cancelled && (
                        <span className="rounded-[7px] bg-danger-soft px-1.5 py-0.5 font-medium text-danger">
                          Cancelled
                        </span>
                      )}
                    </span>
                  </Td>
                  <Td className="whitespace-nowrap">{room ? localize(room.name) : '—'}</Td>
                  <Td className="text-right tabular-nums">
                    <span className="inline-flex items-center gap-1 text-ink-2">
                      <Star className="size-3.5" aria-hidden /> {stars.get(s.id) ?? 0}
                    </span>
                  </Td>
                  <Td>
                    <div className="flex justify-end gap-0.5">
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
                    </div>
                  </Td>
                </Tr>
              );
            })}
          </tbody>
        </Table>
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
