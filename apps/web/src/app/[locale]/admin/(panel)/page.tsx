import { AdminContent } from '@/features/admin/shell/admin-shell';
import { Topbar } from '@/features/admin/shell/topbar';
import { EventsHome } from '@/features/admin/pages/events/events-home';

export default function AdminEventsPage() {
  return (
    <>
      <Topbar>
        <span className="text-[15px] font-medium">All events</span>
      </Topbar>
      <AdminContent>
        <EventsHome />
      </AdminContent>
    </>
  );
}
