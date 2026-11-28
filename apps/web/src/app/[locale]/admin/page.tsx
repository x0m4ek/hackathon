import type { Metadata } from 'next';
import { AdminGate } from '@/features/admin/admin-gate';
import { EventsList } from '@/features/admin/events-list';

export const metadata: Metadata = { title: 'Organizer', robots: { index: false } };

export default function AdminPage() {
  return (
    <AdminGate>
      <EventsList />
    </AdminGate>
  );
}
