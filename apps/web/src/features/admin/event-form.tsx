'use client';

import type { CreateEventInput, Event, LocalizedText } from '@eventloop/shared';
import { useState } from 'react';
import { fromZonedInput, toZonedInput } from '@/lib/zoned-time';
import { LocalizedField, emptyText } from './localized-field';
import { Button, ErrorNote, Field, SelectInput, TextInput } from './ui/primitives';

const DEFAULT_TZ = 'Europe/Bratislava';

interface EventFormValue {
  slug: string;
  name: LocalizedText;
  description: LocalizedText;
  timezone: string;
  start: string;
  end: string;
  venueName: string;
  venueAddress: string;
  defaultLocale: 'en' | 'sk';
}

function fromEvent(event?: Event): EventFormValue {
  const timezone = event?.timezone ?? DEFAULT_TZ;
  return {
    slug: event?.slug ?? '',
    name: event?.name ?? emptyText(),
    description: event?.description ?? emptyText(),
    timezone,
    start: event ? toZonedInput(event.startsAt, timezone) : '',
    end: event ? toZonedInput(event.endsAt, timezone) : '',
    venueName: event?.venueName ?? '',
    venueAddress: event?.venueAddress ?? '',
    defaultLocale: event?.defaultLocale ?? 'en',
  };
}

export function EventForm({
  event,
  submitLabel,
  pending,
  error,
  onSubmit,
}: {
  event?: Event;
  submitLabel: string;
  pending: boolean;
  error: unknown;
  onSubmit: (input: CreateEventInput) => void;
}) {
  const [value, setValue] = useState(() => fromEvent(event));
  const set = <K extends keyof EventFormValue>(key: K, v: EventFormValue[K]) =>
    setValue((old) => ({ ...old, [key]: v }));

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({
          slug: value.slug,
          name: value.name,
          description: value.description,
          timezone: value.timezone,
          startsAt: fromZonedInput(value.start, value.timezone),
          endsAt: fromZonedInput(value.end, value.timezone),
          venueName: value.venueName,
          venueAddress: value.venueAddress,
          defaultLocale: value.defaultLocale,
        });
      }}
    >
      <LocalizedField label="Name" required value={value.name} onChange={(v) => set('name', v)} />
      <LocalizedField
        label="Description"
        multiline
        value={value.description}
        onChange={(v) => set('description', v)}
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="URL slug" hint="Lowercase, digits and dashes. Attendees open /e/<slug>.">
          {(id) => (
            <TextInput
              id={id}
              required
              pattern="[a-z0-9]+(-[a-z0-9]+)*"
              value={value.slug}
              onChange={(e) => set('slug', e.target.value)}
            />
          )}
        </Field>
        <Field label="Time zone" hint="IANA name, e.g. Europe/Bratislava">
          {(id) => (
            <TextInput
              id={id}
              required
              value={value.timezone}
              onChange={(e) => set('timezone', e.target.value)}
            />
          )}
        </Field>
        <Field label="Starts (event time)">
          {(id) => (
            <TextInput
              id={id}
              type="datetime-local"
              required
              value={value.start}
              onChange={(e) => set('start', e.target.value)}
            />
          )}
        </Field>
        <Field label="Ends (event time)">
          {(id) => (
            <TextInput
              id={id}
              type="datetime-local"
              required
              value={value.end}
              onChange={(e) => set('end', e.target.value)}
            />
          )}
        </Field>
        <Field label="Venue">
          {(id) => (
            <TextInput
              id={id}
              required
              value={value.venueName}
              onChange={(e) => set('venueName', e.target.value)}
            />
          )}
        </Field>
        <Field label="Address">
          {(id) => (
            <TextInput
              id={id}
              value={value.venueAddress}
              onChange={(e) => set('venueAddress', e.target.value)}
            />
          )}
        </Field>
        <Field label="Default language">
          {(id) => (
            <SelectInput
              id={id}
              value={value.defaultLocale}
              onChange={(e) => set('defaultLocale', e.target.value as 'en' | 'sk')}
            >
              <option value="en">English</option>
              <option value="sk">Slovenčina</option>
            </SelectInput>
          )}
        </Field>
      </div>
      <ErrorNote error={error} />
      <Button type="submit" variant="primary" disabled={pending}>
        {pending ? 'Saving…' : submitLabel}
      </Button>
    </form>
  );
}
