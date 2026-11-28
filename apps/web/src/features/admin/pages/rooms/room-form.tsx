'use client';

import type { CreateRoomInput, LocalizedText, Room } from '@eventloop/shared';
import { useState } from 'react';
import { LocalizedField, emptyText } from '../../localized-field';
import { Button, ErrorNote, Field, TextInput } from '../../ui/primitives';

export function RoomForm({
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
