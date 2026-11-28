'use client';

import { useEffect, useSyncExternalStore, type ReactNode } from 'react';
import { Link, useRouter } from '@/i18n/navigation';
import { clearAdminToken, getAdminToken } from '@/lib/admin-session';

const noopSubscribe = () => () => {};

/** Client-side gate: the API enforces auth, this only avoids rendering admin screens without a session. */
export function AdminGate({ children }: { children: ReactNode }) {
  const router = useRouter();
  // null on the server (unknown), boolean in the browser.
  const signedIn = useSyncExternalStore(
    noopSubscribe,
    () => Boolean(getAdminToken()),
    () => null,
  );

  useEffect(() => {
    if (signedIn === false) router.replace('/admin/login');
  }, [signedIn, router]);

  if (!signedIn) return null;
  return (
    <div className="min-h-dvh bg-surface">
      <header className="border-b border-line bg-bg">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3">
          <Link href="/admin" className="text-sm font-medium tracking-wide uppercase">
            EventLoop · Organizer
          </Link>
          <button
            type="button"
            className="text-sm text-ink-3 hover:text-ink"
            onClick={() => {
              clearAdminToken();
              router.replace('/admin/login');
            }}
          >
            Sign out
          </button>
        </div>
      </header>
      <main className="mx-auto max-w-4xl px-4 py-8">{children}</main>
    </div>
  );
}
