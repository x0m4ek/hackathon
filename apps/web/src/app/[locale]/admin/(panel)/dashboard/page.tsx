import { DashboardPage } from '@/features/admin/pages/dashboard/dashboard-page';
import { AdminContent } from '@/features/admin/shell/admin-shell';
import { Topbar } from '@/features/admin/shell/topbar';

export default function Page() {
  return (
    <>
      <Topbar />
      <AdminContent>
        <DashboardPage />
      </AdminContent>
    </>
  );
}
