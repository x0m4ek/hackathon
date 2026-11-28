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
import { Button, ErrorNote, Field, TextInput } from '../../ui/primitives';
import { Select } from '../../ui/select';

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
      <LocalizedField
        label="Name"
        tip="Room name as attendees see it in the agenda and on the map."
        required
        value={name}
        onChange={setName}
      />
      <Field
        label="Kind of place"
        tip="Sets the color and icon of this room on the venue map."
        hint="Sets its color and icon on the venue map"
      >
        {(id) => (
          <Select
            id={id}
            value={zone}
            onChange={setZone}
            options={ZONE_KINDS.map((k) => ({ value: k, label: ZONE_LABELS[k] }))}
          />
        )}
      </Field>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Building" tip="Building it is in, if the venue has several. Optional.">
          {(id) => (
            <TextInput id={id} value={building} onChange={(e) => setBuilding(e.target.value)} />
          )}
        </Field>
        <Field label="Floor" tip="Floor label, e.g. “2nd floor”. Optional.">
          {(id) => <TextInput id={id} value={floor} onChange={(e) => setFloor(e.target.value)} />}
        </Field>
        <Field label="Capacity" tip="How many people fit. Optional, shown on session pages.">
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
