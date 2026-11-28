'use client';

// Interim wiring of the earlier tab components into the new page structure; replaced page by page in Task 4–5.
import { Hammer } from 'lucide-react';
import { useAdminEvent } from '../shell/admin-event-context';
import { ImportPanel } from '../import-panel';
import { ShareCard } from '../share-card';
import { EmptyState } from '../ui/empty-state';
import { PageHeader } from '../ui/page-header';
import { Card } from '../ui/primitives';

export const InterimShare = () => <ShareCard slug={useAdminEvent().event.slug} />;
export const InterimImport = () => (
  <Card title="Import">
    <ImportPanel />
  </Card>
);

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
