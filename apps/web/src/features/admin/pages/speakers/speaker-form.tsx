'use client';

import type { CreateSpeakerInput, LocalizedText, Speaker } from '@eventloop/shared';
import { useState } from 'react';
import { LocalizedField, emptyText } from '../../localized-field';
import { ImageUpload } from '../../ui/image-upload';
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
  const [photoUrl, setPhotoUrl] = useState(speaker?.photoUrl ?? null);
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({ name, title, company: company || null, bio, photoUrl });
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Name" tip="Full name as it should appear on session pages.">
          {(id) => (
            <TextInput id={id} required value={name} onChange={(e) => setName(e.target.value)} />
          )}
        </Field>
        <Field label="Company" tip="Where the speaker works. Optional.">
          {(id) => (
            <TextInput id={id} value={company} onChange={(e) => setCompany(e.target.value)} />
          )}
        </Field>
      </div>
      <LocalizedField
        label="Title"
        tip="Role or position, e.g. “CTO” or “Security researcher”."
        value={title}
        onChange={setTitle}
      />
      <LocalizedField
        label="Bio"
        tip="A few sentences about the speaker, shown on their session pages."
        multiline
        value={bio}
        onChange={setBio}
      />
      <ImageUpload
        label="Photo"
        tip="Square portrait. Shown as a round avatar."
        shape="avatar"
        value={photoUrl}
        onChange={setPhotoUrl}
      />
      <ErrorNote error={error} />
      <Button type="submit" variant="primary" disabled={pending}>
        {pending ? 'Saving…' : 'Save speaker'}
      </Button>
    </form>
  );
}
