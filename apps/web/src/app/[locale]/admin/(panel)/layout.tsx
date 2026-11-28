import type { Metadata } from 'next';
import { AdminShell } from '@/features/admin/shell/admin-shell';

export const metadata: Metadata = { title: 'Organizer', robots: { index: false } };

export default function AdminPanelLayout({ children }: LayoutProps<'/[locale]/admin'>) {
  return <AdminShell>{children}</AdminShell>;
}
