import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AdminGate } from '@/features/admin/admin-gate';
import { EventEditor } from '@/features/admin/event-editor';

export const metadata: Metadata = { title: 'Edit event', robots: { index: false } };

export default async function AdminEventPage({ params }: PageProps<'/[locale]/admin/events/[id]'>) {
  const { id } = await params;
  return (
    <AdminGate>
      <Suspense>
        <EventEditor eventId={id} />
      </Suspense>
    </AdminGate>
  );
}
