'use client';

import type {
  CreateSessionInput,
  LocalizedText,
  PublicEvent,
  Session,
  SessionKind,
} from '@eventloop/shared';
import { SESSION_KINDS } from '@eventloop/shared';
import { Check } from 'lucide-react';
import { useState } from 'react';
import { useLocalize } from '@/i18n/use-localize';
import { imageSrc } from '@/lib/image-url';
import { sessionCover } from '@/lib/session-photo';
import { fromZonedInput, toZonedInput } from '@/lib/zoned-time';
import { LocalizedField, emptyText } from '../../localized-field';
import { ImageUpload } from '../../ui/image-upload';
import { Button, ErrorNote, Field, FieldLabel, TextInput } from '../../ui/primitives';
import { Select } from '../../ui/select';
import { DateTimePicker } from '../../ui/date-time-picker';
import { SessionMaterials } from './session-materials';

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
        placeholder={sessionCover(
          { id: session?.id ?? 'new', kind, title, coverUrl: null },
          data.rooms.find((r) => r.id === roomId),
        )}
      />
      {data.speakers.length > 0 && (
        <fieldset className="space-y-2">
          <legend>
            <FieldLabel
              label="Speakers"
              tip="People presenting it. Their photos and bios show on the session page."
            />
          </legend>
          {/* Toggle chips with the speaker's face: selected = lime edge + check. */}
          <div className="flex flex-wrap gap-2">
            {data.speakers.map((speaker) => {
              const on = speakerIds.includes(speaker.id);
              return (
                <button
                  key={speaker.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() =>
                    setSpeakerIds((ids) =>
                      on ? ids.filter((x) => x !== speaker.id) : [...ids, speaker.id],
                    )
                  }
                  className={`inline-flex h-10 items-center gap-2 rounded-full border-[1.5px] py-1 pr-3.5 pl-1 text-sm font-bold transition-colors duration-[120ms] ${
                    on
                      ? 'border-accent bg-accent-soft text-ink'
                      : 'border-line bg-card text-ink-2 hover:border-ink hover:text-ink'
                  }`}
                >
                  {speaker.photoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element -- speaker photo
                    <img
                      src={imageSrc(speaker.photoUrl)}
                      alt=""
                      className="size-7 shrink-0 rounded-full bg-surface object-cover"
                    />
                  ) : (
                    <span
                      aria-hidden
                      className="grid size-7 shrink-0 place-items-center rounded-full bg-surface text-[11px] font-extrabold text-ink-2"
                    >
                      {speaker.name
                        .split(/\s+/)
                        .map((p) => p[0])
                        .slice(0, 2)
                        .join('')
                        .toUpperCase()}
                    </span>
                  )}
                  {speaker.name}
                  {on && <Check className="size-4 text-accent-ink" aria-hidden />}
                </button>
              );
            })}
          </div>
        </fieldset>
      )}
      {session && <SessionMaterials sessionId={session.id} slug={data.event.slug} />}
      <ErrorNote error={error} />
      <Button type="submit" variant="primary" disabled={pending}>
        {pending ? 'Saving…' : 'Save session'}
      </Button>
    </form>
  );
}
