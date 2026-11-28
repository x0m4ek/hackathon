'use client';

import { iconButtonClass } from '@/components/ui';
import { Menu } from 'lucide-react';
import type { ReactNode } from 'react';
import { AccountMenu } from './account-menu';
import { useSidebarState } from './sidebar-state';

export function Topbar({ children, actions }: { children?: ReactNode; actions?: ReactNode }) {
  const { setOpen } = useSidebarState();
  return (
    <header className="sticky top-0 z-20 flex h-16 print:hidden items-center gap-3 border-b border-line bg-bg/85 px-4 backdrop-blur-md sm:px-6">
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`-ml-2 ${iconButtonClass} md:hidden`}
        aria-label="Open navigation"
      >
        <Menu className="size-5" aria-hidden />
      </button>
      <div className="flex min-w-0 flex-1 items-center gap-3">{children}</div>
      <div className="flex items-center gap-2">
        {actions}
        <AccountMenu />
      </div>
    </header>
  );
}
