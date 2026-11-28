import { UserDetailPage } from '@/features/admin/pages/users/user-detail-page';
import { AdminContent } from '@/features/admin/shell/admin-shell';
import { Topbar } from '@/features/admin/shell/topbar';

export default async function Page({ params }: PageProps<'/[locale]/admin/users/[id]'>) {
  const { id } = await params;
  return (
    <>
      <Topbar />
      <AdminContent>
        <UserDetailPage id={id} />
      </AdminContent>
    </>
  );
}
