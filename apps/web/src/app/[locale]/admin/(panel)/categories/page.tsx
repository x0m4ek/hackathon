import { CategoriesPage } from '@/features/admin/pages/categories/categories-page';
import { AdminContent } from '@/features/admin/shell/admin-shell';
import { Topbar } from '@/features/admin/shell/topbar';

export default function Page() {
  return (
    <>
      <Topbar />
      <AdminContent>
        <CategoriesPage />
      </AdminContent>
    </>
  );
}
