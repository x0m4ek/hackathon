'use client';

// Interim wiring of the earlier tab components into the new page structure; replaced page by page in Task 4–5.
import type { CreateEventInput } from '@eventloop/shared';
import { Hammer } from 'lucide-react';
import { useAdminEvent } from '../shell/admin-event-context';
import { AnnouncementsTab } from '../announcements-tab';
import { ClockTab } from '../clock-tab';
import { EventForm } from '../event-form';
import { ImportPanel } from '../import-panel';
import { RoomsTab } from '../rooms-tab';
import { SessionsTab } from '../sessions-tab';
import { ShareCard } from '../share-card';
import { SpeakersTab } from '../speakers-tab';
import { EmptyState } from '../ui/empty-state';
import { PageHeader } from '../ui/page-header';
import { Card } from '../ui/primitives';
import { useAdminApi } from '../use-admin-api';
import { useEventMutation } from '../use-event-mutation';

export const InterimSessions = () => <SessionsTab data={useAdminEvent().data} />;
export const InterimRooms = () => <RoomsTab data={useAdminEvent().data} />;
export const InterimSpeakers = () => <SpeakersTab data={useAdminEvent().data} />;
export const InterimAnnouncements = () => <AnnouncementsTab data={useAdminEvent().data} />;
export const InterimLive = () => <ClockTab data={useAdminEvent().data} />;
export const InterimShare = () => <ShareCard slug={useAdminEvent().event.slug} />;
export const InterimImport = () => (
  <Card title="Import">
    <ImportPanel />
  </Card>
);

export function InterimSettings() {
  const { event } = useAdminEvent();
  const adminApi = useAdminApi();
  const update = useEventMutation(event.slug, (input: CreateEventInput) =>
    adminApi(`/admin/events/${event.id}`, { method: 'PATCH', body: input }),
  );
  return (
    <Card title="Event details">
      <EventForm
        event={event}
        submitLabel="Save changes"
        pending={update.isPending}
        error={update.error}
        onSubmit={(input) => update.mutate(input)}
      />
    </Card>
  );
}

export function ComingSoon({ title }: { title: string }) {
  return (
    <>
      <PageHeader title={title} />
      <EmptyState
        icon={Hammer}
        title="Being built right now"
        body="This page lands later in the build plan."
      />
    </>
  );
}
