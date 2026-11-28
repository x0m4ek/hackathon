'use client';

import { type Admin, AdminSchema } from '@eventloop/shared';
import { useQuery } from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';
import { getAdminSession, getServerAdminSession, subscribeAdminSession } from '@/lib/admin-session';
import { useAdminApi } from '../use-admin-api';

/** `signedIn`: null until known (server, or while asking the API). `admin` refreshes from /admin/me. */
export function useAdminSession(): { signedIn: boolean | null; admin: Admin | null } {
  const adminApi = useAdminApi();
  const session = useSyncExternalStore(
    subscribeAdminSession,
    getAdminSession,
    getServerAdminSession,
  );
  const me = useQuery({
    queryKey: ['admin', 'me'],
    queryFn: () => adminApi('/admin/me', { schema: AdminSchema }),
    enabled: session.signedIn === true,
    staleTime: 60_000,
  });
  return {
    signedIn: session.signedIn,
    admin: session.signedIn ? (me.data ?? session.admin) : null,
  };
}
