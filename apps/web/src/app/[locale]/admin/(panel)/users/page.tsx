import { UsersPage } from '@/features/admin/pages/users/users-page';
import { AdminContent } from '@/features/admin/shell/admin-shell';
import { Topbar } from '@/features/admin/shell/topbar';

export default function Page() {
  return (
    <>
      <Topbar />
      <AdminContent>
        <UsersPage />
      </AdminContent>
    </>
  );
}
