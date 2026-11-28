'use client';

import {
  type CreateRoomInput,
  type LocalizedText,
  type Room,
  ZONE_KINDS,
  type ZoneKind,
} from '@eventloop/shared';
import { useState } from 'react';
import { LocalizedField, emptyText } from '../../localized-field';
import { Button, ErrorNote, Field, SelectInput, TextInput } from '../../ui/primitives';

export const ZONE_LABELS: Record<ZoneKind, string> = {
  stage: 'Stage',
  room: 'Room',
  food: 'Food & drinks',
  registration: 'Registration',
  lounge: 'Lounge',
  other: 'Other',
};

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
  const [zone, setZone] = useState<ZoneKind>(room?.zone ?? 'room');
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
          zone,
          // Placement on the venue map is edited on the Venue map page.
          floorId: room?.floorId ?? null,
          area: room?.area ?? null,
        });
      }}
    >
      <LocalizedField label="Name" required value={name} onChange={setName} />
      <Field label="Kind of place" hint="Sets its color and icon on the venue map">
        {(id) => (
          <SelectInput id={id} value={zone} onChange={(e) => setZone(e.target.value as ZoneKind)}>
            {ZONE_KINDS.map((kind) => (
              <option key={kind} value={kind}>
                {ZONE_LABELS[kind]}
              </option>
            ))}
          </SelectInput>
        )}
      </Field>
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
