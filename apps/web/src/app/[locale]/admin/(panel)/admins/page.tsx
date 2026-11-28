import { AdminsPage } from '@/features/admin/pages/admins/admins-page';
import { AdminContent } from '@/features/admin/shell/admin-shell';
import { Topbar } from '@/features/admin/shell/topbar';

export default function Page() {
  return (
    <>
      <Topbar />
      <AdminContent>
        <AdminsPage />
      </AdminContent>
    </>
  );
}
