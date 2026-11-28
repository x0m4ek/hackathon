'use client';

import type {
  CreateSessionInput,
  LocalizedText,
  PublicEvent,
  Session,
  SessionKind,
} from '@eventloop/shared';
import { SESSION_KINDS } from '@eventloop/shared';
import { useState } from 'react';
import { useLocalize } from '@/i18n/use-localize';
import { fromZonedInput, toZonedInput } from '@/lib/zoned-time';
import { LocalizedField, emptyText } from '../../localized-field';
import { Button, ErrorNote, Field, SelectInput, TextInput } from '../../ui/primitives';

export function SessionForm({
  data,
  session,
  pending,
  error,
  onSubmit,
}: {
  data: PublicEvent;
  session?: Session;
  pending: boolean;
  error: unknown;
  onSubmit: (input: CreateSessionInput) => void;
}) {
  const localize = useLocalize();
  const tz = data.event.timezone;
  const [title, setTitle] = useState<LocalizedText>(session?.title ?? emptyText());
  const [description, setDescription] = useState<LocalizedText>(
    session?.description ?? emptyText(),
  );
  const [kind, setKind] = useState<SessionKind>(session?.kind ?? 'talk');
  const [track, setTrack] = useState(session?.track ?? '');
  const [roomId, setRoomId] = useState(session?.roomId ?? data.rooms[0]?.id ?? '');
  const [start, setStart] = useState(toZonedInput(session?.startsAt ?? data.event.startsAt, tz));
  const [end, setEnd] = useState(
    toZonedInput(
      session?.endsAt ?? new Date(Date.parse(data.event.startsAt) + 60 * 60_000).toISOString(),
      tz,
    ),
  );
  const [speakerIds, setSpeakerIds] = useState<string[]>(session?.speakerIds ?? []);

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({
          title,
          description,
          kind,
          track: track || null,
          roomId,
          startsAt: fromZonedInput(start, tz),
          endsAt: fromZonedInput(end, tz),
          speakerIds,
        });
      }}
    >
      <LocalizedField label="Title" required value={title} onChange={setTitle} />
      <LocalizedField label="Description" multiline value={description} onChange={setDescription} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Room">
          {(id) => (
            <SelectInput
              id={id}
              required
              value={roomId}
              onChange={(e) => setRoomId(e.target.value)}
            >
              {data.rooms.map((room) => (
                <option key={room.id} value={room.id}>
                  {localize(room.name)}
                </option>
              ))}
            </SelectInput>
          )}
        </Field>
        <Field label="Type">
          {(id) => (
            <SelectInput
              id={id}
              value={kind}
              onChange={(e) => setKind(e.target.value as SessionKind)}
            >
              {SESSION_KINDS.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </SelectInput>
          )}
        </Field>
        <Field label={`Starts (${tz})`}>
          {(id) => (
            <TextInput
              id={id}
              type="datetime-local"
              required
              value={start}
              onChange={(e) => setStart(e.target.value)}
            />
          )}
        </Field>
        <Field label={`Ends (${tz})`}>
          {(id) => (
            <TextInput
              id={id}
              type="datetime-local"
              required
              value={end}
              onChange={(e) => setEnd(e.target.value)}
            />
          )}
        </Field>
        <Field label="Track">
          {(id) => <TextInput id={id} value={track} onChange={(e) => setTrack(e.target.value)} />}
        </Field>
      </div>
      {data.speakers.length > 0 && (
        <fieldset className="space-y-2">
          <legend className="text-xs font-medium text-ink-2">Speakers</legend>
          <div className="grid gap-1 sm:grid-cols-2">
            {data.speakers.map((speaker) => (
              <label key={speaker.id} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={speakerIds.includes(speaker.id)}
                  onChange={(e) =>
                    setSpeakerIds((ids) =>
                      e.target.checked ? [...ids, speaker.id] : ids.filter((x) => x !== speaker.id),
                    )
                  }
                />
                {speaker.name}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <ErrorNote error={error} />
      <Button type="submit" variant="primary" disabled={pending}>
        {pending ? 'Saving…' : 'Save session'}
      </Button>
    </form>
  );
}
