import { AdminEventProvider } from '@/features/admin/shell/admin-event-context';

export default async function AdminEventLayout({
  children,
  params,
}: LayoutProps<'/[locale]/admin/e/[eventId]'>) {
  const { eventId } = await params;
  return <AdminEventProvider eventId={eventId}>{children}</AdminEventProvider>;
}
