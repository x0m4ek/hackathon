'use client';

import type { CreateEventInput } from '@eventloop/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useLocalize } from '@/i18n/use-localize';
import { useRouter } from '@/i18n/navigation';
import { EventForm } from '../../event-form';
import { useAdminEvent } from '../../shell/admin-event-context';
import { useConfirm } from '../../ui/confirm';
import { PageHeader } from '../../ui/page-header';
import { Button, Card } from '../../ui/primitives';
import { useToast } from '../../ui/toast';
import { useAdminApi } from '../../use-admin-api';
import { useEventAction } from '../../use-event-action';

export function SettingsPage() {
  const { event } = useAdminEvent();
  const adminApi = useAdminApi();
  const confirm = useConfirm();
  const toast = useToast();
  const router = useRouter();
  const localize = useLocalize();
  const queryClient = useQueryClient();

  const update = useEventAction(
    event.slug,
    (input: CreateEventInput) =>
      adminApi(`/admin/events/${event.id}`, { method: 'PATCH', body: input }),
    'Event details saved',
  );
  const remove = useMutation({
    mutationFn: () => adminApi(`/admin/events/${event.id}`, { method: 'DELETE' }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin'] });
      toast.success('Event deleted');
      router.replace('/admin');
    },
    onError: (error) => toast.error(error),
  });

  return (
    <>
      <PageHeader
        title="Settings"
        description="Name, dates, venue, look and visibility of this event."
      />
      <div className="space-y-6">
        <Card title="Event details">
          <EventForm
            event={event}
            submitLabel="Save changes"
            pending={update.isPending}
            error={update.error}
            onSubmit={(input) => update.mutate(input)}
          />
        </Card>
        <section className="rounded-md border border-danger/40 bg-bg p-6">
          <h2 className="text-base font-medium text-danger">Delete event</h2>
          <p className="mt-1 max-w-2xl text-sm text-ink-2">
            Removes the event with all rooms, sessions, speakers, announcements and attendees&apos;
            saved schedules. Export it first if you might need it again.
          </p>
          <Button
            variant="danger-solid"
            className="mt-4"
            loading={remove.isPending}
            onClick={async () => {
              const ok = await confirm({
                title: `Delete ${localize(event.name)}?`,
                body: 'This cannot be undone.',
                confirmLabel: 'Delete event',
                tone: 'danger',
                typeToConfirm: event.slug,
              });
              if (ok) remove.mutate();
            }}
          >
            Delete this event
          </Button>
        </section>
      </div>
    </>
  );
}
