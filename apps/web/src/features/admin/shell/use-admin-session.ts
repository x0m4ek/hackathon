'use client';

import { type Admin, AdminSchema } from '@eventloop/shared';
import { useQuery } from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';
import { getAdminToken, getStoredAdmin, subscribeAdminSession } from '@/lib/admin-session';
import { useAdminApi } from '../use-admin-api';

/** `signedIn`: null on the server (unknown), boolean in the browser. `admin` refreshes from /admin/me. */
export function useAdminSession(): { signedIn: boolean | null; admin: Admin | null } {
  const adminApi = useAdminApi();
  const signedIn = useSyncExternalStore(
    subscribeAdminSession,
    () => Boolean(getAdminToken()),
    () => null,
  );
  const stored = useSyncExternalStore(subscribeAdminSession, getStoredAdminJson, () => null);
  const me = useQuery({
    queryKey: ['admin', 'me'],
    queryFn: () => adminApi('/admin/me', { schema: AdminSchema }),
    enabled: signedIn === true,
    staleTime: 60_000,
  });
  return { signedIn, admin: me.data ?? (stored ? (JSON.parse(stored) as Admin) : null) };
}

// useSyncExternalStore needs a stable snapshot: compare by serialized value.
function getStoredAdminJson(): string | null {
  const admin = getStoredAdmin();
  return admin ? JSON.stringify(admin) : null;
}
