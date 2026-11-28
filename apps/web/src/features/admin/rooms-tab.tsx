'use client';

import type { CreateRoomInput, LocalizedText, PublicEvent, Room } from '@eventloop/shared';
import { useState } from 'react';
import { useLocalize } from '@/i18n/use-localize';
import { LocalizedField, emptyText } from './localized-field';
import { Button, Card, ErrorNote, Field, Modal, TextInput } from './ui/primitives';
import { useAdminApi } from './use-admin-api';
import { useEventMutation } from './use-event-mutation';

export function RoomsTab({ data }: { data: PublicEvent }) {
  const adminApi = useAdminApi();
  const localize = useLocalize();
  const [editing, setEditing] = useState<Room | 'new' | null>(null);
  const base = `/admin/events/${data.event.id}/rooms`;

  const save = useEventMutation(
    data.event.slug,
    ({ id, input }: { id?: string; input: CreateRoomInput }) =>
      adminApi(id ? `${base}/${id}` : base, { method: id ? 'PATCH' : 'POST', body: input }),
  );
  const remove = useEventMutation(data.event.slug, (id: string) =>
    adminApi(`${base}/${id}`, { method: 'DELETE' }),
  );

  return (
    <Card
      title="Rooms"
      actions={
        <Button variant="primary" onClick={() => setEditing('new')}>
          Add room
        </Button>
      }
    >
      <ErrorNote error={remove.error} />
      <ul className="divide-y divide-line">
        {data.rooms.map((room) => (
          <li key={room.id} className="flex items-center justify-between gap-3 py-3">
            <div>
              <p className="font-medium">{localize(room.name)}</p>
              <p className="text-xs text-ink-3">
                {[room.building, room.floor, room.capacity && `${room.capacity} seats`]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            </div>
            <div className="flex gap-1">
              <Button variant="ghost" onClick={() => setEditing(room)}>
                Edit
              </Button>
              <Button
                variant="ghost"
                onClick={() => confirm(`Delete ${localize(room.name)}?`) && remove.mutate(room.id)}
              >
                Delete
              </Button>
            </div>
          </li>
        ))}
      </ul>
      <Modal
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing === 'new' ? 'Add room' : 'Edit room'}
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
      </Modal>
    </Card>
  );
}

function RoomForm({
  room,
  pending,
  error,
  onSubmit,
}: {
  room?: Room;
  pending: boolean;
  error: unknown;
  onSubmit: (input: CreateRoomInput) => void;
}) {
  const [name, setName] = useState<LocalizedText>(room?.name ?? emptyText());
  const [building, setBuilding] = useState(room?.building ?? '');
  const [floor, setFloor] = useState(room?.floor ?? '');
  const [capacity, setCapacity] = useState(room?.capacity?.toString() ?? '');
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({
          name,
          building: building || null,
          floor: floor || null,
          capacity: capacity ? Number(capacity) : null,
        });
      }}
    >
      <LocalizedField label="Name" required value={name} onChange={setName} />
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Building">
          {(id) => (
            <TextInput id={id} value={building} onChange={(e) => setBuilding(e.target.value)} />
          )}
        </Field>
        <Field label="Floor">
          {(id) => <TextInput id={id} value={floor} onChange={(e) => setFloor(e.target.value)} />}
        </Field>
        <Field label="Capacity">
          {(id) => (
            <TextInput
              id={id}
              type="number"
              min={1}
              value={capacity}
              onChange={(e) => setCapacity(e.target.value)}
            />
          )}
        </Field>
      </div>
      <ErrorNote error={error} />
      <Button type="submit" variant="primary" disabled={pending}>
        {pending ? 'Saving…' : 'Save room'}
      </Button>
    </form>
  );
}
