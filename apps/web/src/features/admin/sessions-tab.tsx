'use client';

import {
  type CreateSessionInput,
  type Locale,
  type LocalizedText,
  type PublicEvent,
  SESSION_KINDS,
  type Session,
  type SessionKind,
} from '@eventloop/shared';
import { useLocale } from 'next-intl';
import { useState } from 'react';
import { useLocalize } from '@/i18n/use-localize';
import { formatRange } from '@/lib/format';
import { fromZonedInput, toZonedInput } from '@/lib/zoned-time';
import { LocalizedField, emptyText } from './localized-field';
import { Button, Card, ErrorNote, Field, Modal, SelectInput, TextInput } from './ui/primitives';
import { useAdminApi } from './use-admin-api';
import { useEventMutation } from './use-event-mutation';

export function SessionsTab({ data }: { data: PublicEvent }) {
  const adminApi = useAdminApi();
  const localize = useLocalize();
  const locale = useLocale() as Locale;
  const [editing, setEditing] = useState<Session | 'new' | null>(null);
  const { event } = data;
  const base = `/admin/events/${event.id}/sessions`;
  const rooms = new Map(data.rooms.map((r) => [r.id, r]));

  const save = useEventMutation(
    event.slug,
    ({ id, input }: { id?: string; input: CreateSessionInput }) =>
      adminApi(id ? `${base}/${id}` : base, { method: id ? 'PATCH' : 'POST', body: input }),
  );
  const action = useEventMutation(
    event.slug,
    ({ id, op }: { id: string; op: 'cancel' | 'restore' | 'delete' }) =>
      op === 'delete'
        ? adminApi(`${base}/${id}`, { method: 'DELETE' })
        : adminApi(`${base}/${id}/${op}`, { method: 'POST' }),
  );

  return (
    <Card
      title="Sessions"
      actions={
        <Button
          variant="primary"
          onClick={() => setEditing('new')}
          disabled={data.rooms.length === 0}
          title={data.rooms.length ? undefined : 'Add a room first'}
        >
          Add session
        </Button>
      }
    >
      <p className="mb-3 text-sm text-ink-2">Changes appear on attendees&apos; phones instantly.</p>
      <ErrorNote error={action.error} />
      <ul className="divide-y divide-line">
        {data.sessions.map((session) => {
          const cancelled = session.status === 'cancelled';
          const room = rooms.get(session.roomId);
          return (
            <li key={session.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className={`font-medium ${cancelled ? 'text-ink-3 line-through' : ''}`}>
                  {localize(session.title)}
                </p>
                <p className="text-xs text-ink-3">
                  {formatRange(session.startsAt, session.endsAt, event.timezone, locale)}
                  {room && ` · ${localize(room.name)}`}
                  {cancelled && ' · Cancelled'}
                </p>
              </div>
              <div className="flex flex-wrap gap-1">
                <Button variant="ghost" onClick={() => setEditing(session)}>
                  Edit
                </Button>
                <Button
                  variant="ghost"
                  onClick={() =>
                    action.mutate({ id: session.id, op: cancelled ? 'restore' : 'cancel' })
                  }
                >
                  {cancelled ? 'Restore' : 'Cancel'}
                </Button>
                <Button
                  variant="ghost"
                  onClick={() =>
                    confirm(`Delete "${localize(session.title)}"?`) &&
                    action.mutate({ id: session.id, op: 'delete' })
                  }
                >
                  Delete
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
      <Modal
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing === 'new' ? 'Add session' : 'Edit session'}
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
      </Modal>
    </Card>
  );
}

function SessionForm({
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
