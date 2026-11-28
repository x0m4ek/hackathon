'use client';

import type { CreateEventInput, Event, LocalizedText } from '@eventloop/shared';
import { useState } from 'react';
import { useLocalize } from '@/i18n/use-localize';
import { eventPhoto, photoUrl } from '@/lib/session-photo';
import { toSlug } from '@/lib/slug';
import { fromZonedInput, toZonedInput } from '@/lib/zoned-time';
import { LocalizedField, emptyText } from './localized-field';
import { useCategories } from './pages/categories/use-categories';
import { ImageUpload } from './ui/image-upload';
import { Button, ErrorNote, Field, TextInput } from './ui/primitives';
import { Select } from './ui/select';
import { DateTimePicker } from './ui/date-time-picker';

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
  coverUrl: string | null;
  logoUrl: string | null;
  categoryId: string;
  published: boolean;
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
    coverUrl: event?.coverUrl ?? null,
    logoUrl: event?.logoUrl ?? null,
    categoryId: event?.categoryId ?? '',
    published: event?.published ?? true,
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
  const localize = useLocalize();
  const categories = useCategories();
  const [value, setValue] = useState(() => fromEvent(event));
  const set = <K extends keyof EventFormValue>(key: K, v: EventFormValue[K]) =>
    setValue((old) => ({ ...old, [key]: v }));
  // New events take their slug from the English name until the organizer edits it.
  const [slugTouched, setSlugTouched] = useState(!!event);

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
          coverUrl: value.coverUrl,
          logoUrl: value.logoUrl,
          categoryId: value.categoryId || null,
          published: value.published,
        });
      }}
    >
      <LocalizedField
        label="Name"
        tip="Event title shown on the event page, in the directory and in the browser tab."
        required
        value={value.name}
        onChange={(name) =>
          setValue((old) => ({
            ...old,
            name,
            slug: slugTouched ? old.slug : toSlug(name.en).replace(/-+$/, ''),
          }))
        }
      />
      <LocalizedField
        label="Description"
        tip="One or two sentences under the title on the event page."
        multiline
        value={value.description}
        onChange={(v) => set('description', v)}
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <Field
          label="URL slug"
          tip="The short address of the event: /e/<slug>. Changing it breaks old links and QR codes."
          hint="Lowercase, digits and dashes. Attendees open /e/<slug>."
        >
          {(id) => (
            <TextInput
              id={id}
              required
              pattern="[a-z0-9]+(-[a-z0-9]+)*"
              value={value.slug}
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              onChange={(e) => {
                setSlugTouched(true);
                set('slug', toSlug(e.target.value));
              }}
              onBlur={() => set('slug', value.slug.replace(/-+$/, ''))}
            />
          )}
        </Field>
        <Field
          label="Time zone"
          tip="All session times are entered and shown in this zone, whatever the visitor’s own."
          hint="IANA name, e.g. Europe/Bratislava"
        >
          {(id) => (
            <TextInput
              id={id}
              required
              value={value.timezone}
              onChange={(e) => set('timezone', e.target.value)}
            />
          )}
        </Field>
        <Field
          label="Starts (event time)"
          tip="When the event opens. Used for the “live” status and the countdown."
        >
          {(id) => (
            <DateTimePicker
              id={id}
              required
              value={value.start}
              onChange={(v) => set('start', v)}
            />
          )}
        </Field>
        <Field
          label="Ends (event time)"
          tip="When the event is over. After this the event shows as ended."
        >
          {(id) => (
            <DateTimePicker id={id} required value={value.end} onChange={(v) => set('end', v)} />
          )}
        </Field>
        <Field
          label="Venue"
          tip="Place name, e.g. the building. Shown on the event page and used for the map."
        >
          {(id) => (
            <TextInput
              id={id}
              required
              value={value.venueName}
              onChange={(e) => set('venueName', e.target.value)}
            />
          )}
        </Field>
        <Field label="Address" tip="Street and city. Used for the Google map on the events page.">
          {(id) => (
            <TextInput
              id={id}
              value={value.venueAddress}
              onChange={(e) => set('venueAddress', e.target.value)}
            />
          )}
        </Field>
        <Field
          label="Default language"
          tip="Language attendees see first; they can switch any time."
        >
          {(id) => (
            <Select
              id={id}
              value={value.defaultLocale}
              onChange={(v) => set('defaultLocale', v)}
              options={[
                { value: 'en', label: 'English' },
                { value: 'sk', label: 'Slovenčina' },
              ]}
            />
          )}
        </Field>
        <Field
          label="Category"
          tip="Groups the event in the public events directory."
          hint="Groups the event in the public directory."
        >
          {(id) => (
            <Select
              id={id}
              value={value.categoryId}
              onChange={(v) => set('categoryId', v)}
              options={[
                { value: '', label: 'No category' },
                ...(categories.data ?? []).map((c) => ({ value: c.id, label: localize(c.name) })),
              ]}
            />
          )}
        </Field>
      </div>
      <ImageUpload
        label="Cover"
        tip="Big wide photo at the top of the event page and on its card."
        hint="Wide photo, 16:9. Without one, LinkUp picks a stock photo."
        value={value.coverUrl}
        onChange={(v) => set('coverUrl', v)}
        // Existing events: the stock photo attendees see until a cover is uploaded (by saved slug).
        // New events get a plain drop zone; a stock preview that changes with every typed letter
        // of the slug is noise.
        placeholder={event ? photoUrl(eventPhoto(event.slug)) : undefined}
      />
      <ImageUpload
        label="Logo"
        tip="Square logo shown over the cover. Transparent PNG works best."
        shape="logo"
        hint="Square. Without one, the LinkUp mark is shown."
        value={value.logoUrl}
        onChange={(v) => set('logoUrl', v)}
      />
      <label className="flex items-start gap-3 rounded-sm border-[1.5px] border-line p-3.5">
        <input
          type="checkbox"
          role="switch"
          checked={value.published}
          onChange={(e) => set('published', e.target.checked)}
          className="mt-0.5 size-5 shrink-0 accent-accent"
        />
        <span>
          <span className="block text-sm font-bold text-ink">Published</span>
          <span className="block text-[13px] font-medium text-ink-3">
            Listed in the public events directory. Drafts still open by direct link.
          </span>
        </span>
      </label>
      <ErrorNote error={error} />
      <Button type="submit" variant="primary" disabled={pending}>
        {pending ? 'Saving…' : submitLabel}
      </Button>
    </form>
  );
}
