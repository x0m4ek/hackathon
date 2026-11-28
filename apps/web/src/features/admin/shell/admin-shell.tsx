'use client';

import { useEffect, type ReactNode } from 'react';
import { useRouter } from '@/i18n/navigation';
import { ConfirmProvider } from '../ui/confirm';
import { ToastProvider } from '../ui/toast';
import { Sidebar } from './sidebar';
import { SidebarStateProvider } from './sidebar-state';
import { useAdminSession } from './use-admin-session';

/** Signed-in frame for every admin page. The API enforces auth; this only avoids rendering without a session. */
export function AdminShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { signedIn } = useAdminSession();

  useEffect(() => {
    if (signedIn === false) router.replace('/admin/login');
  }, [signedIn, router]);

  if (!signedIn) return null;
  return (
    <ToastProvider>
      <ConfirmProvider>
        <SidebarStateProvider>
          <div className="min-h-dvh bg-surface md:flex">
            <Sidebar />
            <div className="min-w-0 flex-1">{children}</div>
          </div>
        </SidebarStateProvider>
      </ConfirmProvider>
    </ToastProvider>
  );
}

export function AdminContent({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-[1200px] px-4 py-8 sm:px-6 lg:px-10">{children}</main>
  );
}
