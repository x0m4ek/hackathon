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
import { ImageUpload } from '../../ui/image-upload';
import { Button, ErrorNote, Field, FieldLabel, TextInput } from '../../ui/primitives';
import { Select } from '../../ui/select';
import { DateTimePicker } from '../../ui/date-time-picker';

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
  const [coverUrl, setCoverUrl] = useState(session?.coverUrl ?? null);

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
          coverUrl,
        });
      }}
    >
      <LocalizedField
        label="Title"
        tip="Session name as it appears in the agenda."
        required
        value={title}
        onChange={setTitle}
      />
      <LocalizedField
        label="Description"
        tip="What happens in the session. Shown on the session page."
        multiline
        value={description}
        onChange={setDescription}
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Room" tip="Where it takes place. Attendees get directions to this room.">
          {(id) => (
            <Select
              id={id}
              value={roomId}
              onChange={setRoomId}
              placeholder="Pick a room"
              options={data.rooms.map((r) => ({ value: r.id, label: localize(r.name) }))}
            />
          )}
        </Field>
        <Field
          label="Type"
          tip="Kind of session. Sets its label and the stock photo if there is no cover."
        >
          {(id) => (
            <Select
              id={id}
              value={kind}
              onChange={setKind}
              options={SESSION_KINDS.map((k) => ({
                value: k,
                label: k[0].toUpperCase() + k.slice(1),
              }))}
            />
          )}
        </Field>
        <Field label={`Starts (${tz})`} tip="Start time in the event time zone.">
          {(id) => <DateTimePicker id={id} required value={start} onChange={setStart} />}
        </Field>
        <Field label={`Ends (${tz})`} tip="End time. Live progress and “ends in” use it.">
          {(id) => <DateTimePicker id={id} required value={end} onChange={setEnd} />}
        </Field>
        <Field
          label="Track"
          tip="Optional theme, e.g. “AI” or “Security”. Attendees can filter by it."
        >
          {(id) => <TextInput id={id} value={track} onChange={(e) => setTrack(e.target.value)} />}
        </Field>
      </div>
      <ImageUpload
        label="Cover"
        tip="Photo on the session card and page. Optional."
        hint="Optional. Without one, attendees see a stock photo that fits the session."
        value={coverUrl}
        onChange={setCoverUrl}
      />
      {data.speakers.length > 0 && (
        <fieldset className="space-y-2">
          <legend>
            <FieldLabel
              label="Speakers"
              tip="People presenting it. Their photos and bios show on the session page."
            />
          </legend>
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
