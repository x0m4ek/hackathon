'use client';

import type { CreateSpeakerInput, LocalizedText, PublicEvent, Speaker } from '@eventloop/shared';
import { useState } from 'react';
import { useLocalize } from '@/i18n/use-localize';
import { LocalizedField, emptyText } from './localized-field';
import { Button, Card, ErrorNote, Field, Modal, TextInput } from './ui/primitives';
import { useAdminApi } from './use-admin-api';
import { useEventMutation } from './use-event-mutation';

export function SpeakersTab({ data }: { data: PublicEvent }) {
  const adminApi = useAdminApi();
  const localize = useLocalize();
  const [editing, setEditing] = useState<Speaker | 'new' | null>(null);
  const base = `/admin/events/${data.event.id}/speakers`;

  const save = useEventMutation(
    data.event.slug,
    ({ id, input }: { id?: string; input: CreateSpeakerInput }) =>
      adminApi(id ? `${base}/${id}` : base, { method: id ? 'PATCH' : 'POST', body: input }),
  );
  const remove = useEventMutation(data.event.slug, (id: string) =>
    adminApi(`${base}/${id}`, { method: 'DELETE' }),
  );

  return (
    <Card
      title="Speakers"
      actions={
        <Button variant="primary" onClick={() => setEditing('new')}>
          Add speaker
        </Button>
      }
    >
      <ErrorNote error={remove.error} />
      <ul className="divide-y divide-line">
        {data.speakers.map((speaker) => (
          <li key={speaker.id} className="flex items-center justify-between gap-3 py-3">
            <div>
              <p className="font-medium">{speaker.name}</p>
              <p className="text-xs text-ink-3">
                {[localize(speaker.title), speaker.company].filter(Boolean).join(' · ')}
              </p>
            </div>
            <div className="flex gap-1">
              <Button variant="ghost" onClick={() => setEditing(speaker)}>
                Edit
              </Button>
              <Button
                variant="ghost"
                onClick={() => confirm(`Delete ${speaker.name}?`) && remove.mutate(speaker.id)}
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
        title={editing === 'new' ? 'Add speaker' : 'Edit speaker'}
      >
        <SpeakerForm
          speaker={editing === 'new' ? undefined : (editing ?? undefined)}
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

function SpeakerForm({
  speaker,
  pending,
  error,
  onSubmit,
}: {
  speaker?: Speaker;
  pending: boolean;
  error: unknown;
  onSubmit: (input: CreateSpeakerInput) => void;
}) {
  const [name, setName] = useState(speaker?.name ?? '');
  const [title, setTitle] = useState<LocalizedText>(speaker?.title ?? emptyText());
  const [company, setCompany] = useState(speaker?.company ?? '');
  const [bio, setBio] = useState<LocalizedText>(speaker?.bio ?? emptyText());
  const [photoUrl, setPhotoUrl] = useState(speaker?.photoUrl ?? '');
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({ name, title, company: company || null, bio, photoUrl: photoUrl || null });
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Name">
          {(id) => (
            <TextInput id={id} required value={name} onChange={(e) => setName(e.target.value)} />
          )}
        </Field>
        <Field label="Company">
          {(id) => (
            <TextInput id={id} value={company} onChange={(e) => setCompany(e.target.value)} />
          )}
        </Field>
      </div>
      <LocalizedField label="Title" value={title} onChange={setTitle} />
      <LocalizedField label="Bio" multiline value={bio} onChange={setBio} />
      <Field label="Photo URL">
        {(id) => (
          <TextInput
            id={id}
            type="url"
            value={photoUrl}
            onChange={(e) => setPhotoUrl(e.target.value)}
          />
        )}
      </Field>
      <ErrorNote error={error} />
      <Button type="submit" variant="primary" disabled={pending}>
        {pending ? 'Saving…' : 'Save speaker'}
      </Button>
    </form>
  );
}
