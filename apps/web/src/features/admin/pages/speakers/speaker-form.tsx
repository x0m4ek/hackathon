'use client';

import type { CreateSpeakerInput, LocalizedText, Speaker } from '@eventloop/shared';
import { useState } from 'react';
import { LocalizedField, emptyText } from '../../localized-field';
import { Button, ErrorNote, Field, TextInput } from '../../ui/primitives';

export function SpeakerForm({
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
