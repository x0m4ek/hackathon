'use client';

import { type Locale, type PublicEvent, effectiveNow } from '@eventloop/shared';
import { useLocale } from 'next-intl';
import { useState } from 'react';
import { formatDay, formatTime } from '@/lib/format';
import { fromZonedInput, toZonedInput } from '@/lib/zoned-time';
import { Button, Card, ErrorNote, Field, TextInput } from './ui/primitives';
import { useAdminApi } from './use-admin-api';
import { useEventMutation } from './use-event-mutation';

/** Demo clock: makes "Now & Next" behave as if it were event day. */
export function ClockTab({ data }: { data: PublicEvent }) {
  const adminApi = useAdminApi();
  const locale = useLocale() as Locale;
  const { event } = data;
  const [value, setValue] = useState(() =>
    toZonedInput(event.simulatedNow ?? event.startsAt, event.timezone),
  );
  const now = effectiveNow(event, new Date()).toISOString();

  const setClock = useEventMutation(event.slug, (simulatedNow: string | null) =>
    adminApi(`/admin/events/${event.id}/clock`, { method: 'PUT', body: { simulatedNow } }),
  );

  return (
    <Card title="Event clock">
      <p className="mb-4 text-sm text-ink-2">
        Attendees currently see{' '}
        <strong className="font-medium text-ink">
          {formatDay(now, event.timezone, locale)}, {formatTime(now, event.timezone, locale)}
        </strong>{' '}
        {event.simulatedNow ? '(simulated, keeps ticking)' : '(real time)'}.
      </p>
      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          setClock.mutate(fromZonedInput(value, event.timezone));
        }}
      >
        <Field label={`Jump to (${event.timezone})`}>
          {(id) => (
            <TextInput
              id={id}
              type="datetime-local"
              required
              value={value}
              onChange={(e) => setValue(e.target.value)}
            />
          )}
        </Field>
        <Button type="submit" variant="primary" disabled={setClock.isPending}>
          Set time
        </Button>
        <Button
          variant="secondary"
          onClick={() => setClock.mutate(null)}
          disabled={setClock.isPending || !event.simulatedNow}
        >
          Use real time
        </Button>
      </form>
      <div className="mt-3">
        <ErrorNote error={setClock.error} />
      </div>
    </Card>
  );
}
