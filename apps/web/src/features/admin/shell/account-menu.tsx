'use client';

import { LogOut, UserRound } from 'lucide-react';
import { useRef } from 'react';
import { Link, useRouter } from '@/i18n/navigation';
import { clearAdminToken } from '@/lib/admin-session';
import { useAdminSession } from './use-admin-session';

export function AccountMenu() {
  const { admin } = useAdminSession();
  const router = useRouter();
  const details = useRef<HTMLDetailsElement>(null);
  const initials = (admin?.name ?? '?')
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join('');

  return (
    <details ref={details} className="relative">
      <summary
        className="grid size-9 cursor-pointer list-none place-items-center rounded-full bg-accent-soft text-xs font-bold text-accent-ink hover:brightness-95 [&::-webkit-details-marker]:hidden"
        aria-label="Account"
      >
        {initials}
      </summary>
      <div className="absolute right-0 z-30 mt-2 w-64 rounded-md border-[1.5px] border-line bg-card p-2 shadow-lg shadow-shadow">
        <div className="px-3 py-2">
          <p className="truncate text-sm font-bold">{admin?.name}</p>
          <p className="truncate text-xs text-ink-3">{admin?.email}</p>
        </div>
        <div className="my-1 h-px bg-line" />
        <Link
          href="/admin/account"
          onClick={() => details.current?.removeAttribute('open')}
          className="flex h-10 items-center gap-2 rounded-full px-3 text-sm font-bold text-ink-2 hover:bg-surface hover:text-ink"
        >
          <UserRound className="size-4" aria-hidden /> My account
        </Link>
        <button
          type="button"
          onClick={() => {
            clearAdminToken();
            router.replace('/admin/login');
          }}
          className="flex h-10 w-full items-center gap-2 rounded-full px-3 text-sm font-bold text-ink-2 hover:bg-surface hover:text-ink"
        >
          <LogOut className="size-4" aria-hidden /> Sign out
        </button>
      </div>
    </details>
  );
}
