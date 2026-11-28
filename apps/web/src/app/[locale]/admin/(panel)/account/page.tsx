import { AccountPage } from '@/features/admin/pages/account/account-page';
import { AdminContent } from '@/features/admin/shell/admin-shell';
import { Topbar } from '@/features/admin/shell/topbar';

export default function Page() {
  return (
    <>
      <Topbar />
      <AdminContent>
        <AccountPage />
      </AdminContent>
    </>
  );
}
