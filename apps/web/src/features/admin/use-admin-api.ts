'use client';

import { useCallback } from 'react';
import { useRouter } from '@/i18n/navigation';
import { ApiError, api } from '@/lib/api';
import { clearAdminToken, getAdminToken } from '@/lib/admin-session';

type ApiArgs<T> = Parameters<typeof api<T>>;

/** `api()` with the admin token attached; an expired or revoked session sends the organizer back to login. */
export function useAdminApi() {
  const router = useRouter();
  return useCallback(
    async <T = void>(
      path: ApiArgs<T>[0],
      options: Omit<NonNullable<ApiArgs<T>[1]>, 'token'> = {},
    ): Promise<T> => {
      try {
        return await api<T>(path, { ...options, token: getAdminToken() });
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          clearAdminToken();
          router.replace('/admin/login');
        }
        throw error;
      }
    },
    [router],
  );
}
