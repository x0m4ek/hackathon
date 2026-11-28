'use client';

import type { CreateRoomInput, Room } from '@eventloop/shared';
import { CalendarDays, DoorOpen, MapPin, Pencil, Plus, Shapes, Trash2, Users } from 'lucide-react';
import { useState } from 'react';
import { useLocalize } from '@/i18n/use-localize';
import { useAdminEvent } from '../../shell/admin-event-context';
import { useConfirm } from '../../ui/confirm';
import { EmptyState } from '../../ui/empty-state';
import { PageHeader } from '../../ui/page-header';
import { Button } from '../../ui/primitives';
import { SidePanel } from '../../ui/side-panel';
import { DataTable, IconButton, IconTile, MediaCell, Stat } from '../../ui/table';
import { useAdminApi } from '../../use-admin-api';
import { useEventAction } from '../../use-event-action';
import { RoomForm, ZONE_LABELS } from './room-form';

export function RoomsPage() {
  const { event, data } = useAdminEvent();
  const adminApi = useAdminApi();
  const confirm = useConfirm();
  const localize = useLocalize();
  const [editing, setEditing] = useState<Room | 'new' | null>(null);
  const base = `/admin/events/${event.id}/rooms`;

  const save = useEventAction(
    event.slug,
    ({ id, input }: { id?: string; input: CreateRoomInput }) =>
      adminApi(id ? `${base}/${id}` : base, { method: id ? 'PATCH' : 'POST', body: input }),
    ({ id }) => (id ? 'Room updated' : 'Room added'),
  );
  const remove = useEventAction(
    event.slug,
    (room: Room) => adminApi(`${base}/${room.id}`, { method: 'DELETE' }),
    'Room deleted',
  );

  return (
    <>
      <PageHeader
        title="Rooms & zones"
        description="Every place attendees can go: stages and rooms that host sessions, plus registration, catering or lounges."
        actions={
          <Button variant="primary" onClick={() => setEditing('new')}>
            <Plus className="size-4" aria-hidden /> New room
          </Button>
        }
      />
      {data.rooms.length === 0 ? (
        <EmptyState
          icon={DoorOpen}
          title="No rooms yet"
          body="Add the first room — sessions need a place."
          action={
            <Button variant="primary" onClick={() => setEditing('new')}>
              Add a room
            </Button>
          }
        />
      ) : (
        <DataTable
          label="Rooms"
          rows={data.rooms}
          rowKey={(r) => r.id}
          onRowClick={(r) => setEditing(r)}
          footer={`${data.rooms.length} room${data.rooms.length === 1 ? '' : 's'}`}
          columns={[
            {
              key: 'name',
              header: 'Name',
              icon: DoorOpen,
              cell: (r) => (
                <MediaCell
                  media={<IconTile icon={DoorOpen} color={`var(--color-zone-${r.zone})`} />}
                  title={localize(r.name)}
                  subtitle={r.name.sk && r.name.sk !== r.name.en ? `SK: ${r.name.sk}` : undefined}
                />
              ),
            },
            {
              key: 'kind',
              header: 'Kind',
              icon: Shapes,
              cell: (r) => (
                <span className="inline-flex items-center gap-2 text-ink-2">
                  <span
                    aria-hidden
                    className="size-2.5 rounded-full"
                    style={{ background: `var(--color-zone-${r.zone})` }}
                  />
                  {ZONE_LABELS[r.zone]}
                </span>
              ),
            },
            {
              key: 'where',
              header: 'Where',
              icon: MapPin,
              cell: (r) => (
                <span className="text-ink-2">
                  {[r.building, r.floor].filter(Boolean).join(' · ') || '—'}
                </span>
              ),
            },
            {
              key: 'capacity',
              header: 'Capacity',
              align: 'right',
              cell: (r) => <Stat icon={Users}>{r.capacity ?? '—'}</Stat>,
            },
            {
              key: 'sessions',
              header: 'Sessions',
              align: 'right',
              cell: (r) => (
                <Stat icon={CalendarDays}>
                  {data.sessions.filter((s) => s.roomId === r.id).length}
                </Stat>
              ),
            },
          ]}
          actions={(room) => {
            const sessionCount = data.sessions.filter((s) => s.roomId === room.id).length;
            return (
              <>
                <IconButton label="Edit" onClick={() => setEditing(room)}>
                  <Pencil className="size-4" aria-hidden />
                </IconButton>
                <IconButton
                  label="Delete"
                  tone="danger"
                  onClick={async () => {
                    const ok = await confirm({
                      title: `Delete ${localize(room.name)}?`,
                      body: sessionCount
                        ? `It still hosts ${sessionCount} session(s); move them first.`
                        : 'This cannot be undone.',
                      confirmLabel: 'Delete room',
                      tone: 'danger',
                    });
                    if (ok) remove.mutate(room);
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
        title={editing === 'new' ? 'New room' : 'Edit room'}
      >
        <RoomForm
          room={editing === 'new' ? undefined : (editing ?? undefined)}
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
