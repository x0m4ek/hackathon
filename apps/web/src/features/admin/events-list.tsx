'use client';

import { type CreateEventInput, type Event, EventSchema } from '@eventloop/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { z } from 'zod';
import { useLocalize } from '@/i18n/use-localize';
import { Link, useRouter } from '@/i18n/navigation';
import { EventForm } from './event-form';
import { ImportPanel } from './import-panel';
import { Button, Card, ErrorNote, Modal } from './ui';
import { useAdminApi } from './use-admin-api';

export function EventsList() {
  const adminApi = useAdminApi();
  const router = useRouter();
  const localize = useLocalize();
  const queryClient = useQueryClient();
  const [creating, setCreating] = useState(false);

  const events = useQuery({
    queryKey: ['admin', 'events'],
    queryFn: () => adminApi('/admin/events', { schema: z.array(EventSchema) }),
  });
  const create = useMutation({
    mutationFn: (input: CreateEventInput) =>
      adminApi<Event>('/admin/events', { method: 'POST', body: input, schema: EventSchema }),
    onSuccess: (event) => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'events'] });
      router.push(`/admin/events/${event.id}`);
    },
  });

  return (
    <div className="space-y-6">
      <Card
        title="Events"
        actions={
          <Button variant="primary" onClick={() => setCreating(true)}>
            <Plus className="size-4" aria-hidden /> New event
          </Button>
        }
      >
        <ErrorNote error={events.error} />
        {events.data?.length === 0 && (
          <p className="text-sm text-ink-2">No events yet. Create one or import a config below.</p>
        )}
        <ul className="divide-y divide-line">
          {events.data?.map((event) => (
            <li key={event.id}>
              <Link
                href={`/admin/events/${event.id}`}
                className="flex items-center justify-between gap-4 py-3 hover:text-accent-ink"
              >
                <span className="font-medium">{localize(event.name)}</span>
                <span className="text-sm text-ink-3">/e/{event.slug}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Card>

      <Card title="Import an event from JSON">
        <p className="mb-3 text-sm text-ink-2">
          One file describes the whole event: rooms, speakers and sessions. Re-importing updates it
          and keeps attendees&apos; saved sessions.
        </p>
        <ImportPanel onImported={(r) => router.push(`/admin/events/${r.eventId}`)} />
      </Card>

      <Modal open={creating} onClose={() => setCreating(false)} title="New event">
        <EventForm
          submitLabel="Create event"
          pending={create.isPending}
          error={create.error}
          onSubmit={(input) => create.mutate(input)}
        />
      </Modal>
    </div>
  );
}
