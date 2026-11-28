'use client';

// Interim wiring of the earlier tab components into the new page structure; replaced page by page in Task 4–5.
import { Hammer } from 'lucide-react';
import { EmptyState } from '../ui/empty-state';
import { PageHeader } from '../ui/page-header';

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
