import { ComingSoon } from '@/features/admin/pages/interim';
import { AdminContent } from '@/features/admin/shell/admin-shell';
import { Topbar } from '@/features/admin/shell/topbar';

export default function Page() {
  return (
    <>
      <Topbar />
      <AdminContent>
        <ComingSoon title="My account" />
      </AdminContent>
    </>
  );
}
